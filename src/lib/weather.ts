import { useQuery } from "@tanstack/react-query";

export type Weather = {
  tempNow: number;
  humidity: number;
  wind: number;
  code: number;
  daily: { date: string; max: number; min: number; rain: number; code: number }[];
};

export type Alert = { level: "info" | "warning"; text: string };

export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=auto&forecast_days=5`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather unavailable");
  const d = await res.json();
  return {
    tempNow: d.current.temperature_2m,
    humidity: d.current.relative_humidity_2m,
    wind: d.current.wind_speed_10m,
    code: d.current.weather_code,
    daily: d.daily.time.map((date: string, i: number) => ({
      date,
      max: d.daily.temperature_2m_max[i],
      min: d.daily.temperature_2m_min[i],
      rain: d.daily.precipitation_sum[i],
      code: d.daily.weather_code[i],
    })),
  };
}

export function describeCode(code: number) {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  return "Thunderstorm";
}

export function buildAlerts(w: Weather): Alert[] {
  const alerts: Alert[] = [];
  const heavyRain = w.daily.find((d) => d.rain >= 30);
  if (heavyRain)
    alerts.push({ level: "warning", text: `Heavy rain expected (${Math.round(heavyRain.rain)} mm). Delay spraying and secure harvested grain.` });
  if (w.daily.some((d) => d.code >= 95))
    alerts.push({ level: "warning", text: "Thunderstorm likely in the next few days. Keep livestock sheltered." });
  if (w.daily.some((d) => d.max >= 40))
    alerts.push({ level: "warning", text: "Heatwave: temperatures above 40°C. Irrigate in the evening and drink plenty of water." });
  if (w.daily.some((d) => d.min <= 5))
    alerts.push({ level: "warning", text: "Cold wave: frost risk. Cover seedlings and give light irrigation at night." });
  const dry = w.daily.every((d) => d.rain < 1);
  if (dry && alerts.length === 0)
    alerts.push({ level: "info", text: "No rain expected this week. Plan irrigation accordingly." });
  if (alerts.length === 0) alerts.push({ level: "info", text: "Normal weather ahead. Good time for field work." });
  return alerts;
}

export function useWeather(lat?: number, lon?: number) {
  return useQuery({
    queryKey: ["weather", lat, lon],
    queryFn: () => fetchWeather(lat!, lon!),
    enabled: lat != null && lon != null,
    staleTime: 30 * 60 * 1000,
  });
}
