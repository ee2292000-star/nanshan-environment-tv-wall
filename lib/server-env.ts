import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type ServerEnvDiagnostics = {
  envLocalExists: boolean;
  envLocalPath: string;
  moenvSource: "process.env" | ".env.local" | "missing";
  cwaSource: "process.env" | ".env.local" | "missing";
  envLocalError: string | null;
  message: string;
  setupStatus: "missing-env-local" | "missing-api-key" | "ready";
};

export type ServerEnvConfig = {
  moenvKey: string;
  cwaKey: string;
  diagnostics: ServerEnvDiagnostics;
};

const SENSITIVE_NAME_PATTERN = /(KEY|TOKEN|SECRET|PASSWORD|AUTH|COOKIE|CREDENTIAL)/i;

function parseEnvLocal(content: string) {
  const result: Record<string, string> = {};

  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;

    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) return;

    const name = trimmed.slice(0, equalsIndex).trim();
    let value = trimmed.slice(equalsIndex + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (name) result[name] = value;
  });

  return result;
}

function readEnvLocal() {
  const envLocalPath = join(process.cwd(), ".env.local");

  if (!existsSync(envLocalPath)) {
    return {
      path: envLocalPath,
      exists: false,
      values: {},
      error: null
    };
  }

  try {
    return {
      path: envLocalPath,
      exists: true,
      values: parseEnvLocal(readFileSync(envLocalPath, "utf8")),
      error: null
    };
  } catch (error) {
    return {
      path: envLocalPath,
      exists: true,
      values: {},
      error: error instanceof Error ? error.message : "Unable to read .env.local"
    };
  }
}

function firstValue(values: Array<string | undefined>) {
  return values.find((value) => typeof value === "string" && value.trim().length > 0)?.trim() || "";
}

function sourceFor(processValue: string, localValue: string) {
  if (processValue) return "process.env" as const;
  if (localValue) return ".env.local" as const;
  return "missing" as const;
}

function getSetupStatus(envLocalExists: boolean, hasMoenvKey: boolean, hasCwaKey: boolean) {
  if (!envLocalExists) return "missing-env-local" as const;
  if (!hasMoenvKey || !hasCwaKey) return "missing-api-key" as const;
  return "ready" as const;
}

function getSetupMessage(setupStatus: ServerEnvDiagnostics["setupStatus"]) {
  if (setupStatus === "missing-env-local") {
    return "請在專案根目錄建立 .env.local，並加入 MOENV_API_KEY 與 CWA_API_KEY";
  }

  if (setupStatus === "missing-api-key") {
    return "尚未設定 API Key";
  }

  return "API Key 已設定";
}

export function getServerEnvConfig(): ServerEnvConfig {
  const local = readEnvLocal();
  const localValues = local.values as Record<string, string | undefined>;

  const processMoenv = firstValue([process.env.MOENV_API_KEY, process.env.EPA_API_KEY]);
  const processCwa = firstValue([process.env.CWA_API_KEY, process.env.CWB_API_KEY]);
  const localMoenv = firstValue([localValues.MOENV_API_KEY, localValues.EPA_API_KEY]);
  const localCwa = firstValue([localValues.CWA_API_KEY, localValues.CWB_API_KEY]);
  const moenvKey = processMoenv || localMoenv;
  const cwaKey = processCwa || localCwa;
  const setupStatus = getSetupStatus(local.exists, Boolean(moenvKey), Boolean(cwaKey));

  return {
    moenvKey,
    cwaKey,
    diagnostics: {
      envLocalExists: local.exists,
      envLocalPath: local.path,
      moenvSource: sourceFor(processMoenv, localMoenv),
      cwaSource: sourceFor(processCwa, localCwa),
      envLocalError: local.error,
      message: getSetupMessage(setupStatus),
      setupStatus
    }
  };
}

export function redactProcessEnvForLogs() {
  return Object.fromEntries(
    Object.keys(process.env)
      .sort()
      .map((key) => {
        const value = process.env[key];
        if (!value) return [key, ""];
        if (SENSITIVE_NAME_PATTERN.test(key)) return [key, `[set:${value.length} chars]`];
        return [key, value.length > 120 ? `${value.slice(0, 120)}...` : value];
      })
  );
}
