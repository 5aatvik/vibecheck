import type { LangId, LanguageCurriculum } from "@/lib/types";
import { PYTHON_CURRICULUM } from "./curriculum-python";
import { JAVASCRIPT_CURRICULUM } from "./curriculum-javascript";
import { CPP_CURRICULUM } from "./curriculum-cpp";
import { SQL_CURRICULUM } from "./curriculum-sql";

export const CURRICULA: Record<LangId, LanguageCurriculum> = {
  python: PYTHON_CURRICULUM,
  javascript: JAVASCRIPT_CURRICULUM,
  cpp: CPP_CURRICULUM,
  sql: SQL_CURRICULUM,
};

export const CURRICULUM_LIST: LanguageCurriculum[] = [
  PYTHON_CURRICULUM,
  JAVASCRIPT_CURRICULUM,
  CPP_CURRICULUM,
  SQL_CURRICULUM,
];

/** Every lesson, boss and capstone across the four 8-tier coding curricula. */
export const CODING_DRILLS = CURRICULUM_LIST.flatMap((c) => c.drills);

/** Tier 0 onboarding calibration checks, per language. */
export const CALIBRATION_DRILLS = CURRICULUM_LIST.flatMap((c) => c.calibration);
