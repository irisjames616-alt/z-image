/* Native route components are registered here. The PageRenderer reads this
   map as a static import so a static export can resolve every route at build
   time. The registry template ships this file; the native authoring agent
   fills it in. Keep it a plain, statically analyzable object literal. */

import type { ComponentType } from "react";
import type { NativeRouteProps } from "./types";

import HomePage from "./HomePage";

type NativeRouteComponent = ComponentType<NativeRouteProps>;

/** Maps route content keys to their rendered components. */
export const nativeRoutes: Record<string, NativeRouteComponent> = {
  "/": HomePage,
};
