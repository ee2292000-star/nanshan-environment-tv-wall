export type AirQualityLevel = "good" | "moderate" | "unhealthy-sensitive" | "unhealthy" | "very-unhealthy" | "hazardous" | "unknown";

export type AirStation = {
  siteName: string;
  county: string;
  pm25: number | null;
  aqi: number | null;
  status: string;
  publishTime: string;
  level: AirQualityLevel;
  latitude: number | null;
  longitude: number | null;
};

export type CountyAirQuality = {
  county: string;
  pm25: number | null;
  aqi: number | null;
  status: string;
  level: AirQualityLevel;
  siteName: string;
};

export type ForecastDay = {
  weekday: string;
  date: string;
  condition: string;
  high: number | null;
  low: number | null;
  rain: number | null;
};

export type EnvironmentDashboardData = {
  envLocalExists: boolean;
  message: string;
  setupStatus: "missing-env-local" | "missing-api-key" | "ready" | "api-fetch-failed";
  updatedAt: string;
  airUpdatedAt: string | null;
  weatherUpdatedAt: string | null;
  nanshan: AirStation | null;
  counties: CountyAirQuality[];
  weather: ForecastDay[];
  messages: string[];
  apiKeys: {
    moenv: boolean;
    cwa: boolean;
  };
  debug: {
    airStationCount: number;
    countyCount: number;
    weatherDayCount: number;
  };
  env: {
    envLocalExists: boolean;
    envLocalPath: string;
    moenvSource: "process.env" | ".env.local" | "missing";
    cwaSource: "process.env" | ".env.local" | "missing";
    envLocalError: string | null;
    message: string;
    setupStatus: "missing-env-local" | "missing-api-key" | "ready";
  };
};

export type EnvironmentApiConfig = {
  moenvKey: string;
  cwaKey: string;
  env: EnvironmentDashboardData["env"];
};

type MoenvRecord = {
  sitename?: string;
  SiteName?: string;
  county?: string;
  County?: string;
  pm2_5?: string;
  "pm2.5"?: string;
  "PM2.5"?: string;
  pm2_5_avg?: string;
  "pm2.5_avg"?: string;
  "PM2.5_AVG"?: string;
  aqi?: string;
  AQI?: string;
  status?: string;
  Status?: string;
  publishtime?: string;
  PublishTime?: string;
  latitude?: string;
  Latitude?: string;
  longitude?: string;
  Longitude?: string;
};

const NANSHAN = {
  latitude: 24.438,
  longitude: 121.376
};

const COUNTY_ORDER = [
  "基隆市",
  "臺北市",
  "新北市",
  "桃園市",
  "新竹市",
  "新竹縣",
  "苗栗縣",
  "臺中市",
  "彰化縣",
  "南投縣",
  "雲林縣",
  "嘉義市",
  "嘉義縣",
  "臺南市",
  "高雄市",
  "屏東縣",
  "宜蘭縣",
  "花蓮縣",
  "臺東縣",
  "澎湖縣",
  "金門縣",
  "連江縣"
];

export function getAirLevel(pm25: number | null, aqi: number | null, status = ""): AirQualityLevel {
  if (typeof pm25 === "number") {
    if (pm25 <= 15) return "good";
    if (pm25 <= 35) return "moderate";
    if (pm25 <= 54) return "unhealthy-sensitive";
    if (pm25 <= 150) return "unhealthy";
    if (pm25 <= 250) return "very-unhealthy";
    return "hazardous";
  }

  if (typeof aqi === "number") {
    if (aqi <= 50) return "good";
    if (aqi <= 100) return "moderate";
    if (aqi <= 150) return "unhealthy-sensitive";
    if (aqi <= 200) return "unhealthy";
    if (aqi <= 300) return "very-unhealthy";
    return "hazardous";
  }

  if (status.includes("良好")) return "good";
  if (status.includes("普通")) return "moderate";
  return "unknown";
}

export function levelLabel(level: AirQualityLevel) {
  const labels: Record<AirQualityLevel, string> = {
    good: "良好",
    moderate: "普通",
    "unhealthy-sensitive": "對敏感族群不健康",
    unhealthy: "不健康",
    "very-unhealthy": "非常不健康",
    hazardous: "危害",
    unknown: "暫無資料"
  };
  return labels[level];
}

export function levelClassName(level: AirQualityLevel) {
  const classes: Record<AirQualityLevel, string> = {
    good: "bg-emerald-100 text-emerald-900 border-emerald-300",
    moderate: "bg-amber-100 text-amber-950 border-amber-300",
    "unhealthy-sensitive": "bg-orange-100 text-orange-950 border-orange-300",
    unhealthy: "bg-red-100 text-red-950 border-red-300",
    "very-unhealthy": "bg-purple-100 text-purple-950 border-purple-300",
    hazardous: "bg-stone-200 text-stone-950 border-stone-400",
    unknown: "bg-stone-100 text-stone-700 border-stone-200"
  };
  return classes[level];
}

export function formatDisplayTime(value: string | null) {
  if (!value) return "資料取得中";
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

function toNumber(value: string | undefined) {
  if (!value || value.trim() === "" || value.trim().toUpperCase() === "ND") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function distanceFromNanshan(station: AirStation) {
  if (station.latitude === null || station.longitude === null) return Number.POSITIVE_INFINITY;
  const latDistance = station.latitude - NANSHAN.latitude;
  const lonDistance = station.longitude - NANSHAN.longitude;
  return Math.sqrt(latDistance * latDistance + lonDistance * lonDistance);
}

function normalizeAirRecord(record: MoenvRecord): AirStation {
  const pm25 = toNumber(record.pm2_5 || record["pm2.5"] || record["PM2.5"] || record.pm2_5_avg || record["pm2.5_avg"] || record["PM2.5_AVG"]);
  const aqi = toNumber(record.aqi || record.AQI);
  const status = record.status || record.Status || levelLabel(getAirLevel(pm25, aqi));

  return {
    siteName: record.sitename || record.SiteName || "未知測站",
    county: record.county || record.County || "其他",
    pm25,
    aqi,
    status,
    publishTime: record.publishtime || record.PublishTime || "",
    level: getAirLevel(pm25, aqi, status),
    latitude: toNumber(record.latitude || record.Latitude),
    longitude: toNumber(record.longitude || record.Longitude)
  };
}

export async function fetchAirQuality(key: string): Promise<{ stations: AirStation[]; message?: string }> {
  if (!key) {
    console.warn("[environment-api] MOENV_API_KEY missing. Skip AQX_P_432 request.");
    return { stations: [], message: "空氣品質 API Key 尚未設定（.env.local 未載入或未填 MOENV_API_KEY）" };
  }

  const url = new URL("https://data.moenv.gov.tw/api/v2/AQX_P_432");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1000");
  url.searchParams.set("api_key", key);

  try {
    const response = await fetch(url.toString(), { next: { revalidate: 600 } });
    console.info(`[environment-api] MOENV AQX_P_432 status=${response.status} ok=${response.ok}`);
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[environment-api] MOENV AQX_P_432 error=${errorText.slice(0, 500)}`);
      throw new Error(`MOENV ${response.status}`);
    }
    const data = (await response.json()) as MoenvRecord[] | { records?: MoenvRecord[] };
    const records = Array.isArray(data) ? data : data.records || [];
    const stations = records.map(normalizeAirRecord);
    console.info(`[environment-api] MOENV AQX_P_432 records=${stations.length}`);
    return { stations };
  } catch (error) {
    console.error("[environment-api] MOENV AQX_P_432 fetch failed", error);
    return { stations: [], message: "空氣品質資料暫無法取得" };
  }
}

export function selectNanshanStation(stations: AirStation[]) {
  const yilanStations = stations.filter((station) => station.county === "宜蘭縣");
  const source = yilanStations.length ? yilanStations : stations;
  return source.slice().sort((a, b) => distanceFromNanshan(a) - distanceFromNanshan(b))[0] || null;
}

export function groupByCounty(stations: AirStation[]) {
  const countyMap = new Map<string, AirStation[]>();
  stations.forEach((station) => {
    if (!countyMap.has(station.county)) countyMap.set(station.county, []);
    countyMap.get(station.county)?.push(station);
  });

  return Array.from(countyMap.entries())
    .map(([county, countyStations]) => {
      const validPm25 = countyStations.map((station) => station.pm25).filter((value): value is number => value !== null);
      const validAqi = countyStations.map((station) => station.aqi).filter((value): value is number => value !== null);
      const pm25 = validPm25.length ? Math.round(validPm25.reduce((sum, value) => sum + value, 0) / validPm25.length) : null;
      const aqi = validAqi.length ? Math.round(validAqi.reduce((sum, value) => sum + value, 0) / validAqi.length) : null;
      const representative = countyStations.slice().sort((a, b) => (b.pm25 || 0) - (a.pm25 || 0))[0];
      const level = getAirLevel(pm25, aqi, representative?.status);

      return {
        county,
        pm25,
        aqi,
        status: representative?.status || levelLabel(level),
        level,
        siteName: representative?.siteName || "測站"
      };
    })
    .sort((a, b) => {
      const aIndex = COUNTY_ORDER.indexOf(a.county);
      const bIndex = COUNTY_ORDER.indexOf(b.county);
      if (aIndex === -1 && bIndex === -1) return a.county.localeCompare(b.county, "zh-Hant");
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });
}

type CwaWeatherElement = {
  elementName?: string;
  ElementName?: string;
  time?: Array<{
    startTime?: string;
    StartTime?: string;
    endTime?: string;
    EndTime?: string;
    elementValue?: Array<Record<string, string | undefined>>;
    ElementValue?: Array<Record<string, string | undefined>>;
  }>;
  Time?: Array<{
    startTime?: string;
    StartTime?: string;
    endTime?: string;
    EndTime?: string;
    elementValue?: Array<Record<string, string | undefined>>;
    ElementValue?: Array<Record<string, string | undefined>>;
  }>;
};

type CwaLocation = {
  locationName?: string;
  LocationName?: string;
  weatherElement?: CwaWeatherElement[];
  WeatherElement?: CwaWeatherElement[];
};

function elementName(element: CwaWeatherElement) {
  return element.elementName || element.ElementName || "";
}

function elementTimes(element: CwaWeatherElement | undefined) {
  return element?.time || element?.Time || [];
}

function elementValue(element: CwaWeatherElement | undefined, index: number, keys: string[]) {
  const time = elementTimes(element)[index];
  const value = (time?.elementValue || time?.ElementValue || [])[0];
  if (!value) return "";

  for (const key of keys) {
    if (value[key]) return value[key] || "";
  }

  return value.value || Object.values(value).find(Boolean) || "";
}

function timeDate(element: CwaWeatherElement | undefined, index: number) {
  const time = elementTimes(element)[index];
  return (time?.startTime || time?.StartTime || time?.endTime || time?.EndTime || "").slice(0, 10);
}

function weekdayFromDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "星期";
  return new Intl.DateTimeFormat("zh-TW", { weekday: "short" }).format(date);
}

export async function fetchNanshanWeather(key: string): Promise<{ weather: ForecastDay[]; message?: string }> {
  if (!key) {
    console.warn("[environment-api] CWA_API_KEY missing. Skip F-D0047-003 request.");
    return { weather: [], message: "天氣 API Key 尚未設定（.env.local 未載入或未填 CWA_API_KEY）" };
  }

  const url = new URL("https://opendata.cwa.gov.tw/api/v1/rest/datastore/F-D0047-003");
  url.searchParams.set("Authorization", key);
  url.searchParams.set("LocationName", "大同鄉");
  url.searchParams.set("format", "JSON");

  try {
    const response = await fetch(url.toString(), { next: { revalidate: 600 } });
    console.info(`[environment-api] CWA F-D0047-003 status=${response.status} ok=${response.ok}`);
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[environment-api] CWA F-D0047-003 error=${errorText.slice(0, 500)}`);
      throw new Error(`CWA ${response.status}`);
    }
    const data = await response.json();
    const locations = data?.records?.Locations?.[0]?.Location as CwaLocation[] | undefined;
    const location = locations?.find((item) => (item.locationName || item.LocationName) === "大同鄉") || locations?.[0];
    const elements = location?.weatherElement || location?.WeatherElement || [];
    const weather = elements.find((item) => elementName(item) === "天氣現象");
    const maxTemp = elements.find((item) => elementName(item) === "最高溫度");
    const minTemp = elements.find((item) => elementName(item) === "最低溫度");
    const rain = elements.find((item) => ["12小時降雨機率", "24小時降雨機率", "降雨機率"].includes(elementName(item)));
    const sourceTimes = elementTimes(weather).length ? elementTimes(weather) : elementTimes(maxTemp).length ? elementTimes(maxTemp) : elementTimes(minTemp);

    const days = sourceTimes.slice(0, 14).reduce<ForecastDay[]>((result, item, index) => {
      const date = timeDate(weather, index) || (item.startTime || item.StartTime || item.endTime || item.EndTime || "").slice(0, 10);
      if (!date || result.some((day) => day.date === date)) return result;
      result.push({
        weekday: weekdayFromDate(date),
        date: date.slice(5).replace("-", "/"),
        condition: elementValue(weather, index, ["Weather", "value"]) || "資料取得中",
        high: toNumber(elementValue(maxTemp, index, ["MaxTemperature", "Temperature", "value"])),
        low: toNumber(elementValue(minTemp, index, ["MinTemperature", "Temperature", "value"])),
        rain: toNumber(elementValue(rain, index, ["ProbabilityOfPrecipitation", "value"]))
      });
      return result;
    }, []);

    const forecast = days.slice(0, 7);
    console.info(`[environment-api] CWA F-D0047-003 location=${location?.locationName || location?.LocationName || "unknown"} days=${forecast.length}`);
    return { weather: forecast };
  } catch (error) {
    console.error("[environment-api] CWA F-D0047-003 fetch failed", error);
    return { weather: [], message: "一週天氣資料暫無法取得" };
  }
}

export async function getEnvironmentDashboardData(config: EnvironmentApiConfig): Promise<EnvironmentDashboardData> {
  const apiKeys = {
    moenv: Boolean(config.moenvKey),
    cwa: Boolean(config.cwaKey)
  };
  console.info(
    `[environment-api] env keys MOENV_API_KEY=${apiKeys.moenv ? "set" : "missing"} source=${config.env.moenvSource} CWA_API_KEY=${apiKeys.cwa ? "set" : "missing"} source=${config.env.cwaSource} envLocalExists=${config.env.envLocalExists}`
  );

  const [airResult, weatherResult] = await Promise.all([fetchAirQuality(config.moenvKey), fetchNanshanWeather(config.cwaKey)]);
  const nanshan = selectNanshanStation(airResult.stations);
  const messages = [airResult.message, weatherResult.message].filter((message): message is string => Boolean(message));
  const counties = groupByCounty(airResult.stations);
  const hasFetchFailure = apiKeys.moenv && apiKeys.cwa && (airResult.stations.length === 0 || weatherResult.weather.length === 0);
  const setupStatus = hasFetchFailure ? "api-fetch-failed" : config.env.setupStatus;
  const message = hasFetchFailure ? "API Key 已設定，但資料來源暫時無法讀取" : config.env.message;

  return {
    envLocalExists: config.env.envLocalExists,
    message,
    setupStatus,
    updatedAt: new Date().toISOString(),
    airUpdatedAt: nanshan?.publishTime || airResult.stations[0]?.publishTime || null,
    weatherUpdatedAt: weatherResult.weather[0]?.date || null,
    nanshan,
    counties,
    weather: weatherResult.weather,
    messages,
    apiKeys,
    debug: {
      airStationCount: airResult.stations.length,
      countyCount: counties.length,
      weatherDayCount: weatherResult.weather.length
    },
    env: config.env
  };
}
