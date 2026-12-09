/**
 * SyncModulesApp: the layers between SyncModules and an application.
 *
 * - ClientSession: network, modules, instances, ownership ( no three.js )
 * - Stage: rendering of the modules views, picking, frame loop
 * - InputRouter + devices ( MouseInput, XRInput ): input as named intents
 * - ToolSet: transform gizmos
 * - App: base class of the applications
 *
 * XRStage and XRInput need three/webxr: import them from their files.
 */
export { default as ClientSession } from "./ClientSession.js";
export { default as Stage } from "./Stage.js";
export { default as Picker } from "./Picker.js";
export { default as InputRouter } from "./InputRouter.js";
export { default as MouseInput } from "./MouseInput.js";
export { default as ToolSet } from "./ToolSet.js";
export { default as App } from "./App.js";
