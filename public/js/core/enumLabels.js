// Screen-side wrappers around core/enumOptions.js: read the loaded data and the current language.
import { t, getLang } from "./i18n.js";
import { data } from "./state.js";
import { stageName, tenantOption, optionName } from "./enumOptions.js";

/** Name of a party / platform stage ("building"), honouring a rename done in Settings. */
export const stageLabel = (code) => stageName(data.enum_option, code || "initiated", getLang(), t(`stage.${code || "initiated"}`));

/** Name of a tenant mapping's status; "" when it has none. */
export const tenantStageLabel = (id) => { const o = tenantOption(data.enum_option, id); return o ? optionName(o, getLang()) : ""; };

/** [{ v, l }] for the party stage dropdowns, with renamed stages. */
export const stageOpts = (stages) => stages.map((v) => ({ v, l: stageLabel(v) }));
