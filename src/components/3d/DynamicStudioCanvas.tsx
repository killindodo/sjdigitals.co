"use client";

import dynamic from "next/dynamic";

export const DynamicStudioCanvas = dynamic(
  () => import("./StudioCanvas").then((m) => m.StudioCanvas),
  { ssr: false },
);
