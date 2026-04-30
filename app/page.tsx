"use client";

import { useEffect, useMemo, useState } from "react";
import type { EnvironmentDashboardData, ForecastDay } from "@/lib/environment";
import {
  formatDisplayTime,
  levelClassName,
  levelLabel
} from "@/lib/environment";

const REFRESH_INTERVAL = 10 * 60 * 1000;
const COUNTY_PAGE_INTERVAL = 10 * 1000;

const EMPTY_DATA: EnvironmentDashboardData = {
  envLocalExists: false,
  message: "資料取得中",
  setupStatus: "missing-env-local",
  updatedAt: "",
  airUpdatedAt: null,
  weatherUpdatedAt: null,
  nanshan: null,
  counties: [],
  weather: [],
  messages: ["資料取得中"],
  apiKeys: {
    moenv: false,
    cwa: false
  },
  debug: {
    airStationCount: 0,
    countyCount: 0,
    weatherDayCount: 0
  },
  env: {
    envLocalExists: false,
    envLocalPath: "",
    moenvSource: "missing",
    cwaSource: "missing",
    envLocalError: null,
    message: "資料取得中",
    setupStatus: "missing-env-local"
  }
};

function valueText(value: number | null, unit = "") {
  return value === null ? "資料取得中" : `${value}${unit}`;
}

function weatherIcon(condition: string) {
  if (condition.includes("雷")) return "⛈";
  if (condition.includes("雨")) return "☔";
  if (condition.includes("晴")) return "☀";
  if (condition.includes("多雲")) return "⛅";
  if (condition.includes("陰")) return "☁";
  return "○";
}

function shortWeather(condition: string) {
  return condition
    .replace("短暫", "")
    .replace("午後", "")
    .replace("時陰", "")
    .replace("雷陣雨", "雷雨")
    .replace("陣雨", "雨");
}

function LoadingCountyCards({ count }: { count: number }) {
  return Array.from({ length: count }).map((_, index) => (
    <div key={index} className="rounded-lg border border-stone-200 bg-white/75 p-4 shadow-sm">
      <div className="mb-3 h-7 w-24 rounded bg-stone-200" />
      <div className="h-12 w-20 rounded bg-stone-200" />
    </div>
  ));
}

function WeatherCard({ day }: { day: ForecastDay }) {
  return (
    <div className="grid min-h-0 grid-cols-[68px_42px_1fr_92px] items-center gap-2 rounded-lg border border-forest-100 bg-white/85 px-3 py-2 shadow-sm">
      <div className="leading-tight">
        <div className="text-xl font-black text-forest-900">{day.weekday}</div>
        <div className="text-sm font-bold text-stone-500">{day.date}</div>
      </div>
      <div className="text-center text-3xl leading-none" aria-hidden="true">
        {weatherIcon(day.condition)}
      </div>
      <div className="truncate text-xl font-black text-ink" title={day.condition}>
        {shortWeather(day.condition)}
      </div>
      <div className="text-right leading-tight">
        <div className="text-base font-black text-stone-700">
          {valueText(day.high, "°")} / {valueText(day.low, "°")}
        </div>
        <div className="text-sm font-black text-forest-700">雨 {valueText(day.rain, "%")}</div>
      </div>
    </div>
  );
}

function LoadingWeatherRows() {
  return Array.from({ length: 7 }).map((_, index) => (
    <div key={index} className="grid min-h-0 grid-cols-[68px_42px_1fr_92px] items-center gap-2 rounded-lg border border-forest-100 bg-white/70 px-3 py-2 text-stone-500">
      <div>
        <div className="h-6 w-12 rounded bg-stone-200" />
        <div className="mt-1 h-4 w-10 rounded bg-stone-200" />
      </div>
      <div className="h-8 w-8 rounded bg-stone-200" />
      <div className="h-6 w-24 rounded bg-stone-200" />
      <div className="space-y-2">
        <div className="ml-auto h-5 w-20 rounded bg-stone-200" />
        <div className="ml-auto h-4 w-14 rounded bg-stone-200" />
      </div>
    </div>
  ));
}

function Legend() {
  const items = [
    ["good", "良好"],
    ["moderate", "普通"],
    ["unhealthy-sensitive", "敏感族群"],
    ["unhealthy", "不健康"]
  ] as const;

  return (
    <div className="hidden gap-2 xl:flex">
      {items.map(([level, label]) => (
        <div key={level} className={`rounded-md border px-3 py-2 text-lg font-black ${levelClassName(level)}`}>
          {label}
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState<EnvironmentDashboardData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [countyPage, setCountyPage] = useState(0);
  const [cardsPerPage, setCardsPerPage] = useState(5);

  useEffect(() => {
    let alive = true;

    async function loadData() {
      try {
        const response = await fetch("/api/environment", { cache: "no-store" });
        if (!response.ok) throw new Error("fetch failed");
        const nextData = (await response.json()) as EnvironmentDashboardData;
        if (alive) setData(nextData);
      } catch {
        if (alive) {
          setData((current) => ({
            ...current,
            messages: current.messages.length ? current.messages : ["暫無資料"]
          }));
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadData();
    const timer = window.setInterval(loadData, REFRESH_INTERVAL);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    function updateCardsPerPage() {
      const width = window.innerWidth;
      if (width >= 1536) setCardsPerPage(5);
      else if (width >= 1280) setCardsPerPage(4);
      else if (width >= 768) setCardsPerPage(3);
      else setCardsPerPage(2);
    }

    updateCardsPerPage();
    window.addEventListener("resize", updateCardsPerPage);
    return () => window.removeEventListener("resize", updateCardsPerPage);
  }, []);

  const nanshanLevel = data.nanshan?.level || "unknown";
  const allCounties = useMemo(() => data.counties.slice(0, 22), [data.counties]);
  const countyPageCount = Math.max(1, Math.ceil(allCounties.length / cardsPerPage));
  const currentCountyPage = countyPage % countyPageCount;
  const visibleCounties = useMemo(() => {
    return allCounties.slice(currentCountyPage * cardsPerPage, currentCountyPage * cardsPerPage + cardsPerPage);
  }, [allCounties, cardsPerPage, currentCountyPage]);
  const messages = loading ? ["資料取得中"] : data.messages;
  const showSetupStatus = !loading && data.setupStatus !== "ready";
  const setupStatusText = data.setupStatus === "missing-env-local"
    ? "尚未建立 .env.local"
    : data.setupStatus === "missing-api-key"
      ? "尚未設定 API Key"
      : data.setupStatus === "api-fetch-failed"
        ? "API Key 已設定，但資料來源暫時無法讀取"
        : "";

  useEffect(() => {
    if (countyPageCount <= 1) return;
    const timer = window.setInterval(() => {
      setCountyPage((current) => (current + 1) % countyPageCount);
    }, COUNTY_PAGE_INTERVAL);
    return () => window.clearInterval(timer);
  }, [countyPageCount]);

  return (
    <main className="min-h-screen bg-rice p-5 text-ink lg:h-screen lg:overflow-hidden">
      <div className="mx-auto flex h-full max-w-[1920px] flex-col gap-5">
        <section className="grid min-h-[250px] grid-cols-1 gap-5 rounded-lg bg-forest-700 p-6 text-white shadow-soft lg:grid-cols-[1.3fr_0.9fr_0.9fr]">
          <div className="flex flex-col justify-between">
            <div>
              <p className="text-3xl font-black text-forest-100">南山環境教育成果</p>
              <h1 className="mt-3 text-6xl font-black leading-tight lg:text-7xl">今日南山空氣品質</h1>
            </div>
            <div className="mt-6 text-2xl font-bold text-forest-50">
              最近測站：{data.nanshan?.siteName || "資料取得中"}
            </div>
          </div>

          <div className="rounded-lg bg-rice p-5 text-ink shadow-sm">
            <div className="text-2xl font-black text-forest-700">PM2.5</div>
            <div className="mt-2 text-8xl font-black leading-none text-forest-900 lg:text-9xl">
              {data.nanshan?.pm25 ?? "--"}
            </div>
            <div className="mt-2 text-2xl font-bold text-stone-600">微克 / 立方公尺</div>
          </div>

          <div className="flex flex-col gap-4 rounded-lg bg-white/95 p-5 text-ink shadow-sm">
            <div className={`rounded-lg border-4 p-4 text-center text-4xl font-black ${levelClassName(nanshanLevel)}`}>
              {data.nanshan?.status || levelLabel(nanshanLevel)}
            </div>
            <div className="grid flex-1 grid-cols-2 gap-3 text-2xl font-black">
              <div className="rounded-lg bg-forest-50 p-4">
                <div className="text-lg text-stone-500">AQI</div>
                <div className="text-5xl text-forest-900">{data.nanshan?.aqi ?? "--"}</div>
              </div>
              <div className="rounded-lg bg-forest-50 p-4">
                <div className="text-lg text-stone-500">更新</div>
                <div className="text-3xl text-forest-900">{formatDisplayTime(data.airUpdatedAt)}</div>
              </div>
            </div>
          </div>
        </section>

        {showSetupStatus ? (
          <section className="rounded-lg border-4 border-amber-300 bg-amber-100 px-6 py-4 text-3xl font-black text-amber-950 shadow-soft">
            {setupStatusText}
            {data.setupStatus === "missing-api-key" && !data.apiKeys.moenv ? "：MOENV_API_KEY" : ""}
            {data.setupStatus === "missing-api-key" && !data.apiKeys.cwa ? " CWA_API_KEY" : ""}
            {data.env.envLocalError ? `（${data.env.envLocalError}）` : ""}
          </section>
        ) : null}

        <section className="grid flex-1 gap-5 lg:grid-cols-[1fr_0.42fr] lg:overflow-hidden">
          <div className="flex min-h-0 flex-col rounded-lg bg-white/70 p-5 shadow-soft">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-4xl font-black text-forest-900">全台 PM2.5 空氣品質</h2>
                <p className="mt-1 text-xl font-bold text-stone-600">依縣市測站平均值呈現，顏色代表空氣品質狀態</p>
              </div>
              <div className="flex items-center gap-4">
                {allCounties.length ? (
                  <div className="rounded-lg bg-forest-100 px-4 py-3 text-xl font-black text-forest-900">
                    {currentCountyPage + 1} / {countyPageCount}
                  </div>
                ) : null}
                <Legend />
              </div>
            </div>

            <div className="grid min-h-0 grid-cols-2 gap-3 overflow-hidden md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {loading && visibleCounties.length === 0 ? (
                <LoadingCountyCards count={cardsPerPage} />
              ) : visibleCounties.length ? (
                visibleCounties.map((county) => (
                  <div key={county.county} className={`rounded-lg border-4 p-4 shadow-sm ${levelClassName(county.level)}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-3xl font-black">{county.county}</div>
                      <div className="text-xl font-black">{county.status}</div>
                    </div>
                    <div className="mt-2 flex items-end gap-2">
                      <div className="text-6xl font-black leading-none">{county.pm25 ?? "--"}</div>
                      <div className="pb-1 text-xl font-bold">PM2.5</div>
                    </div>
                    <div className="mt-2 text-lg font-bold opacity-80">代表測站：{county.siteName}</div>
                  </div>
                ))
              ) : (
                <div className="col-span-full flex min-h-64 items-center justify-center rounded-lg border border-stone-200 bg-white text-5xl font-black text-stone-500">
                  {data.setupStatus === "missing-env-local" ? "尚未建立 .env.local" : data.apiKeys.moenv ? "暫無資料" : "尚未設定 API Key"}
                </div>
              )}
            </div>
          </div>

          <aside className="flex min-h-0 flex-col rounded-lg bg-forest-50 p-5 shadow-soft">
            <div className="mb-4">
              <h2 className="text-4xl font-black text-forest-900">南山一週天氣</h2>
              <p className="mt-1 text-xl font-bold text-stone-600">宜蘭縣大同鄉預報</p>
            </div>

            <div className="grid flex-1 grid-rows-7 grid-cols-1 gap-3 overflow-hidden">
              {data.weather.length ? (
                data.weather.map((day, index) => <WeatherCard key={`${day.date}-${index}`} day={day} />)
              ) : !loading && data.setupStatus === "missing-env-local" ? (
                <div className="row-span-7 flex items-center justify-center rounded-lg border border-amber-300 bg-amber-100 p-5 text-center text-4xl font-black text-amber-950">
                  尚未建立 .env.local
                </div>
              ) : !loading && !data.apiKeys.cwa ? (
                <div className="row-span-7 flex items-center justify-center rounded-lg border border-amber-300 bg-amber-100 p-5 text-center text-4xl font-black text-amber-950">
                  尚未設定 API Key
                </div>
              ) : (
                <LoadingWeatherRows />
              )}
            </div>
          </aside>
        </section>

        <footer className="flex min-h-14 items-center justify-between rounded-lg bg-white/80 px-5 text-xl font-black text-stone-600 shadow-sm">
          <div>{data.message || (messages.length ? messages.join(" ｜ ") : "環境部空氣品質資料、中央氣象署天氣資料")}</div>
          <div>畫面更新：{formatDisplayTime(data.updatedAt || null)}</div>
        </footer>
      </div>
    </main>
  );
}
