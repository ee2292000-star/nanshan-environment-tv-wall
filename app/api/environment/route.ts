import { NextResponse } from "next/server";
import { getEnvironmentDashboardData } from "@/lib/environment";
import { getServerEnvConfig, redactProcessEnvForLogs } from "@/lib/server-env";

export const dynamic = "force-dynamic";

function getEnvDebug(envConfig: ReturnType<typeof getServerEnvConfig>) {
  return {
    envLocalExists: envConfig.diagnostics.envLocalExists,
    cwd: process.cwd(),
    envPath: envConfig.diagnostics.envLocalPath,
    apiKeys: {
      moenv: Boolean(envConfig.moenvKey),
      cwa: Boolean(envConfig.cwaKey)
    },
    moenvKeyLength: envConfig.moenvKey.length,
    cwaKeyLength: envConfig.cwaKey.length
  };
}

export async function GET() {
  const envConfig = getServerEnvConfig();
  const debugEnv = getEnvDebug(envConfig);
  console.info("[environment-api] process.env redacted snapshot", redactProcessEnvForLogs());
  console.info("[environment-api] .env.local diagnostics", envConfig.diagnostics);
  console.info("[environment-api] debug", debugEnv);

  try {
    const data = await getEnvironmentDashboardData({
      moenvKey: envConfig.moenvKey,
      cwaKey: envConfig.cwaKey,
      env: envConfig.diagnostics
    });
    console.info(
      `[environment-api] response airStations=${data.debug.airStationCount} counties=${data.debug.countyCount} weatherDays=${data.debug.weatherDayCount}`
    );
    return NextResponse.json(
      {
        ...data,
        debugEnv
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=600, stale-while-revalidate=120"
        }
      }
    );
  } catch (error) {
    console.error("[environment-api] route failed", error);
    return NextResponse.json(
      {
        envLocalExists: envConfig.diagnostics.envLocalExists,
        message: envConfig.diagnostics.message,
        setupStatus: envConfig.diagnostics.setupStatus,
        updatedAt: new Date().toISOString(),
        airUpdatedAt: null,
        weatherUpdatedAt: null,
        nanshan: null,
        counties: [],
        weather: [],
        messages: ["資料服務發生錯誤"],
        apiKeys: {
          moenv: Boolean(envConfig.moenvKey),
          cwa: Boolean(envConfig.cwaKey)
        },
        debug: {
          airStationCount: 0,
          countyCount: 0,
          weatherDayCount: 0
        },
        debugEnv,
        env: envConfig.diagnostics
      },
      { status: 500 }
    );
  }
}
