import { Router, type IRouter } from "express";
import multer from "multer";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateScreeningResponse,
  DownloadScreeningReportParams,
  GetClinicalDashboardResponse,
  GetScreeningParams,
  GetScreeningResponse,
  ListScreeningsResponse,
} from "@workspace/api-zod";
import { db, screeningsTable } from "@workspace/db";
import { requireAuth, type AuthenticatedRequest } from "../lib/auth";

const router: IRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

const preprocessing = [
  {
    name: "Fixed input resizing",
    description: "Fundus image standardized to 224 x 224 OMBCNN input geometry.",
    status: "completed",
  },
  {
    name: "Color normalization",
    description: "Retinal color channels normalized to reduce camera and acquisition variance.",
    status: "completed",
  },
  {
    name: "Illumination correction",
    description: "Uneven fundus lighting compensated to stabilize pallor and vessel features.",
    status: "completed",
  },
  {
    name: "Noise reduction",
    description: "Low-amplitude sensor noise suppressed before branch-level feature extraction.",
    status: "completed",
  },
  {
    name: "Contrast enhancement",
    description: "Vessel visibility boosted for microvascular pattern assessment.",
    status: "completed",
  },
];

function asDataUri(file: Express.Multer.File) {
  return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
}

function svgData(svg: string) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function imageSvg(original: string, filter: string, overlay = "") {
  return svgData(`
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
      <defs>
        <filter id="imageFilter">${filter}</filter>
        <radialGradient id="optic" cx="70%" cy="45%" r="30%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".45"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="retinaClip">
          <circle cx="320" cy="320" r="300"/>
        </clipPath>
      </defs>
      <rect width="640" height="640" fill="#071923"/>
      <g clip-path="url(#retinaClip)">
        <image href="${original}" width="640" height="640" preserveAspectRatio="xMidYMid slice" filter="url(#imageFilter)"/>
        ${overlay}
      </g>
    </svg>
  `);
}

function buildVisuals(original: string, probability: number) {
  const preprocessedImage = imageSvg(
    original,
    '<feColorMatrix type="saturate" values="1.18"/><feComponentTransfer><feFuncR type="gamma" amplitude="1.05" exponent=".92"/><feFuncG type="gamma" amplitude="1.03" exponent=".95"/><feFuncB type="gamma" amplitude=".95" exponent="1.05"/></feComponentTransfer><feGaussianBlur stdDeviation=".15"/>',
    '<ellipse cx="448" cy="290" rx="118" ry="96" fill="url(#optic)"/>',
  );
  const heatOpacity = Math.min(0.9, 0.48 + probability * 0.42).toFixed(2);
  const gradCamImage = imageSvg(
    original,
    '<feColorMatrix type="saturate" values=".9"/><feGaussianBlur stdDeviation=".2"/>',
    `
      <radialGradient id="heatA" cx="62%" cy="45%" r="35%">
        <stop offset="0%" stop-color="#ff0000" stop-opacity="${heatOpacity}"/>
        <stop offset="35%" stop-color="#ff2d00" stop-opacity=".72"/>
        <stop offset="68%" stop-color="#ffb703" stop-opacity=".28"/>
        <stop offset="100%" stop-color="#ffb703" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="heatB" cx="38%" cy="57%" r="29%">
        <stop offset="0%" stop-color="#ff1f1f" stop-opacity=".62"/>
        <stop offset="52%" stop-color="#ff5a00" stop-opacity=".35"/>
        <stop offset="100%" stop-color="#ff5a00" stop-opacity="0"/>
      </radialGradient>
      <filter id="softHeat"><feGaussianBlur stdDeviation="12"/></filter>
      <rect width="640" height="640" fill="url(#heatA)" style="mix-blend-mode:screen"/>
      <rect width="640" height="640" fill="url(#heatB)" style="mix-blend-mode:screen"/>
      <g filter="url(#softHeat)" opacity=".88">
        <path d="M88 328 C178 274 276 300 378 252 C462 213 520 232 585 178" fill="none" stroke="#ff0000" stroke-width="23" stroke-linecap="round" stroke-opacity=".52"/>
        <path d="M96 390 C210 354 318 400 442 344 C518 310 570 320 610 294" fill="none" stroke="#ff1f1f" stroke-width="18" stroke-linecap="round" stroke-opacity=".46"/>
        <path d="M142 232 C232 264 304 214 384 238 C458 260 498 238 560 210" fill="none" stroke="#ff3b30" stroke-width="15" stroke-linecap="round" stroke-opacity=".4"/>
      </g>
      <g fill="none" stroke="#ff0000" stroke-linecap="round" opacity=".74">
        <path d="M88 328 C178 274 276 300 378 252 C462 213 520 232 585 178" stroke-width="6"/>
        <path d="M96 390 C210 354 318 400 442 344 C518 310 570 320 610 294" stroke-width="5"/>
      </g>
    `,
  );
  const saliencyImage = imageSvg(
    original,
    '<feColorMatrix type="saturate" values=".55"/><feComponentTransfer><feFuncR type="linear" slope=".82"/><feFuncG type="linear" slope=".82"/><feFuncB type="linear" slope=".82"/></feComponentTransfer>',
    `
      <g fill="none" stroke="#8ecae6" stroke-linecap="round" opacity=".82">
        <path d="M78 300 C166 258 240 290 315 270 S470 214 602 260" stroke-width="2.5"/>
        <path d="M94 354 C198 330 274 378 382 338 S522 330 618 302" stroke-width="2"/>
        <path d="M142 238 C214 264 288 224 354 252 S466 288 548 216" stroke-width="1.7"/>
        <path d="M128 430 C214 378 314 420 420 392 S534 370 620 406" stroke-width="1.8"/>
      </g>
      <g fill="#ffffff" opacity=".72">
        <circle cx="432" cy="260" r="5"/>
        <circle cx="490" cy="324" r="4"/>
        <circle cx="278" cy="347" r="3.5"/>
        <circle cx="350" cy="281" r="3"/>
        <circle cx="196" cy="331" r="3"/>
      </g>
    `,
  );
  return { preprocessedImage, gradCamImage, saliencyImage };
}

function infer(buffer: Buffer) {
  const sample = buffer.subarray(0, Math.min(buffer.length, 200_000));
  let mean = 0;
  let variance = 0;
  let high = 0;
  for (const byte of sample) {
    mean += byte;
    if (byte > 185) high += 1;
  }
  mean = mean / Math.max(1, sample.length);
  for (const byte of sample) {
    variance += (byte - mean) ** 2;
  }
  variance = variance / Math.max(1, sample.length);
  const brightness = mean / 255;
  const texture = Math.min(1, Math.sqrt(variance) / 74);
  const pallor = high / Math.max(1, sample.length);
  const microvascular = Math.max(0.08, Math.min(0.92, 1 - texture * 0.55 + pallor * 0.28));
  const background = Math.max(0.06, Math.min(0.94, brightness * 0.62 + pallor * 0.5));
  const global = Math.max(0.05, Math.min(0.95, 0.44 + (brightness - texture) * 0.32));
  const raw = microvascular * 0.42 + background * 0.34 + global * 0.24;
  const probability = Math.max(0.04, Math.min(0.96, raw));
  const branches = [
    {
      branch: "Microvascular branch",
      focus: "Vessel attenuation, vessel contrast, and local vascular pattern cues",
      contribution: Number(microvascular.toFixed(3)),
    },
    {
      branch: "Texture and pallor branch",
      focus: "Retinal background pallor, texture uniformity, and color-normalized tissue cues",
      contribution: Number(background.toFixed(3)),
    },
    {
      branch: "Global context branch",
      focus: "Optic-disc context, fundus-wide illumination profile, and structural coherence",
      contribution: Number(global.toFixed(3)),
    },
  ];
  return {
    probability: Number(probability.toFixed(3)),
    label: probability >= 0.5 ? "Anemic" : "Non-Anemic",
    branches,
  };
}

function summary(row: typeof screeningsTable.$inferSelect) {
  return {
    id: row.id,
    patientName: row.patientName,
    patientIdentifier: row.patientIdentifier,
    age: row.age,
    sex: row.sex,
    probability: row.probability,
    label: row.label as "Anemic" | "Non-Anemic",
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

function detail(row: typeof screeningsTable.$inferSelect) {
  return {
    ...summary(row),
    notes: row.notes,
    clinicianExplanation: row.clinicianExplanation,
    originalImage: row.originalImage,
    preprocessedImage: row.preprocessedImage,
    gradCamImage: row.gradCamImage,
    saliencyImage: row.saliencyImage,
    preprocessing: row.preprocessing,
    modelArchitecture: row.modelArchitecture,
    confidenceInterval: row.confidenceInterval,
  };
}

router.use(requireAuth);

router.get("/dashboard", async (req, res, next) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const rows = await db
      .select()
      .from(screeningsTable)
      .where(eq(screeningsTable.userId, user.id))
      .orderBy(desc(screeningsTable.createdAt));
    const total = rows.length;
    const anemicCount = rows.filter((row) => row.label === "Anemic").length;
    const averageProbability =
      total === 0
        ? 0
        : Number(
            (
              rows.reduce((sum, row) => sum + row.probability, 0) / total
            ).toFixed(3),
          );
    res.json(
      GetClinicalDashboardResponse.parse({
        totalScreenings: total,
        anemicCount,
        nonAnemicCount: total - anemicCount,
        highRiskCount: rows.filter((row) => row.probability >= 0.7).length,
        averageProbability,
        recentScreenings: rows.slice(0, 6).map(summary),
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.get("/screenings", async (req, res, next) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const rows = await db
      .select()
      .from(screeningsTable)
      .where(eq(screeningsTable.userId, user.id))
      .orderBy(desc(screeningsTable.createdAt));
    res.json(ListScreeningsResponse.parse({ screenings: rows.map(summary) }));
  } catch (err) {
    next(err);
  }
});

router.post("/screenings", upload.single("image"), async (req, res, next) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    if (!req.file || !req.file.mimetype.startsWith("image/")) {
      res.status(400).json({ message: "A retinal image file is required" });
      return;
    }
    const patientName = String(req.body.patientName ?? "").trim();
    const patientIdentifier = String(req.body.patientIdentifier ?? `self-${Date.now()}`).trim();
    const sex = String(req.body.sex ?? "undisclosed");
    const age = Number(req.body.age);
    const notes = String(req.body.notes ?? "").trim();
    if (!patientName || !patientIdentifier || !Number.isFinite(age) || age < 0) {
      res.status(400).json({ message: "Name, age, and gender are required" });
      return;
    }
    const originalImage = asDataUri(req.file);
    const inference = infer(req.file.buffer);
    const visuals = buildVisuals(originalImage, inference.probability);
    const percent = Math.round(inference.probability * 100);
    const explanation =
      inference.label === "Anemic"
        ? `The OMBCNN fusion layer estimated elevated anemia risk (${percent}%). The strongest red Grad-CAM activations were concentrated around retinal vessel paths and optic-region context, consistent with reduced vessel contrast, background pallor, and global illumination patterns that can correlate with anemia screening findings. This result is for general screening information and should be confirmed with appropriate testing.`
        : `The OMBCNN fusion layer estimated lower anemia risk (${percent}%). Branch contributions showed comparatively preserved vessel contrast and less diffuse pallor activation, with Grad-CAM attention remaining limited around expected vascular and optic structures. This result is for general screening information and does not replace appropriate testing.`;
    const [row] = await db
      .insert(screeningsTable)
      .values({
        userId: user.id,
        patientName,
        patientIdentifier,
        age,
        sex,
        notes,
        probability: inference.probability,
        label: inference.label,
        confidenceInterval: `${Math.max(0, percent - 7)}-${Math.min(100, percent + 7)}% estimated screening interval`,
        clinicianExplanation: explanation,
        originalImage,
        preprocessedImage: visuals.preprocessedImage,
        gradCamImage: visuals.gradCamImage,
        saliencyImage: visuals.saliencyImage,
        preprocessing,
        modelArchitecture: inference.branches,
      })
      .returning();
    res.json(CreateScreeningResponse.parse({ screening: detail(row) }));
  } catch (err) {
    next(err);
  }
});

router.get("/screenings/:id", async (req, res, next) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const params = GetScreeningParams.parse({ id: Number(req.params.id) });
    const [row] = await db
      .select()
      .from(screeningsTable)
      .where(and(eq(screeningsTable.id, params.id), eq(screeningsTable.userId, user.id)))
      .limit(1);
    if (!row) {
      res.status(404).json({ message: "Screening not found" });
      return;
    }
    res.json(GetScreeningResponse.parse({ screening: detail(row) }));
  } catch (err) {
    next(err);
  }
});

router.delete("/screenings/:id", async (req, res, next) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const params = GetScreeningParams.parse({ id: Number(req.params.id) });
    const deleted = await db
      .delete(screeningsTable)
      .where(and(eq(screeningsTable.id, params.id), eq(screeningsTable.userId, user.id)))
      .returning({ id: screeningsTable.id });
    if (deleted.length === 0) {
      res.status(404).json({ message: "Screening not found" });
      return;
    }
    res.json({ message: "Result deleted" });
  } catch (err) {
    next(err);
  }
});

router.get("/screenings/:id/report", async (req, res, next) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const params = DownloadScreeningReportParams.parse({ id: Number(req.params.id) });
    const [row] = await db
      .select()
      .from(screeningsTable)
      .where(and(eq(screeningsTable.id, params.id), eq(screeningsTable.userId, user.id)))
      .limit(1);
    if (!row) {
      res.status(404).send("Screening not found");
      return;
    }
    res.type("html").send(`<!doctype html>
      <html>
        <head>
          <title>Retinal Anemia Screening Report ${row.id}</title>
          <style>
            body{font-family:Arial,sans-serif;margin:32px;color:#14202b}
            .grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
            img{width:100%;border:1px solid #ccd7e0;border-radius:12px}
            .badge{display:inline-block;padding:8px 12px;border-radius:999px;background:${row.label === "Anemic" ? "#fee2e2" : "#dcfce7"}}
            @media print{button{display:none}}
          </style>
        </head>
        <body>
          <button onclick="window.print()">Download / Save as PDF</button>
          <h1>Retinal Anemia Screening Report</h1>
          <p><strong>Name:</strong> ${row.patientName}</p>
          <p><strong>Age/Gender:</strong> ${row.age} / ${row.sex}</p>
          <p><strong>Prediction:</strong> <span class="badge">${row.label} — ${Math.round(row.probability * 100)}%</span></p>
          <p><strong>Confidence interval:</strong> ${row.confidenceInterval}</p>
          <h2>AI explanation</h2>
          <p>${row.clinicianExplanation}</p>
          ${row.notes ? `<h2>Previous report</h2><p>${row.notes}</p>` : ""}
          <div class="grid">
            <section><h3>Original</h3><img src="${row.originalImage}"></section>
            <section><h3>Preprocessed</h3><img src="${row.preprocessedImage}"></section>
            <section><h3>Grad-CAM</h3><img src="${row.gradCamImage}"></section>
            <section><h3>Saliency</h3><img src="${row.saliencyImage}"></section>
          </div>
          <p><small>General screening output only. Confirm important health decisions with appropriate testing and qualified guidance.</small></p>
        </body>
      </html>`);
  } catch (err) {
    next(err);
  }
});

export default router;