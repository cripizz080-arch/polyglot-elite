/** Single entry point listing every course known to the platform. */
import type { CourseDef } from "./types";
import { english } from "./languages/en/course";
import { spanish } from "./languages/es";
import { german } from "./languages/de";
import { russian } from "./languages/ru";

/**
 * POLYGLOT ELITE teaches four languages. Adding a language means adding a course
 * definition here: no code changes are required elsewhere.
 */
export const COURSES: CourseDef[] = [english, spanish, german, russian];

/** Native languages for which explanations are fully written. */
export const SUPPORTED_NATIVE_LANGUAGES = [{ code: "it", name: "Italiano" }] as const;
