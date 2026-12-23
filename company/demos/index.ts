"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";

/** Demos of your own components, by name. `npm run new:component -- <name> --company` adds to it. */
export const companyDemos: Record<string, ComponentType> = {
};

// Keeps the import above in use while the list is empty.
void dynamic;
