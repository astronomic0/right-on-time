export interface City {
  name: string;
  zone: string;
  lat: number;
  lon: number;
}

const DATA = `
Abu Dhabi,Asia/Dubai,24.5,54.4;Accra,Africa/Accra,5.6,-0.2;Addis Ababa,Africa/Addis_Ababa,9,38.7;Adelaide,Australia/Adelaide,-34.9,138.6
Algiers,Africa/Algiers,36.8,3.1;Amsterdam,Europe/Amsterdam,52.4,4.9;Anchorage,America/Anchorage,61.2,-149.9;Athens,Europe/Athens,38,23.7
Atlanta,America/New_York,33.7,-84.4;Auckland,Pacific/Auckland,-36.8,174.8;Austin,America/Chicago,30.3,-97.7;Baghdad,Asia/Baghdad,33.3,44.4
Bangalore,Asia/Kolkata,13,77.6;Bangkok,Asia/Bangkok,13.8,100.5;Barcelona,Europe/Madrid,41.4,2.2;Beijing,Asia/Shanghai,39.9,116.4
Berlin,Europe/Berlin,52.5,13.4;Bogotá,America/Bogota,4.7,-74.1;Boston,America/New_York,42.4,-71.1;Brisbane,Australia/Brisbane,-27.5,153
Brussels,Europe/Brussels,50.8,4.4;Buenos Aires,America/Argentina/Buenos_Aires,-34.6,-58.4;Cairo,Africa/Cairo,30,31.2;Calgary,America/Edmonton,51,-114.1
Cape Town,Africa/Johannesburg,-33.9,18.4;Caracas,America/Caracas,10.5,-66.9;Casablanca,Africa/Casablanca,33.6,-7.6;Chennai,Asia/Kolkata,13.1,80.3
Chicago,America/Chicago,41.9,-87.6;Copenhagen,Europe/Copenhagen,55.7,12.6;Dallas,America/Chicago,32.8,-96.8;Delhi,Asia/Kolkata,28.6,77.2
Denver,America/Denver,39.7,-105;Dhaka,Asia/Dhaka,23.8,90.4;Doha,Asia/Qatar,25.3,51.5;Dubai,Asia/Dubai,25.2,55.3
Dublin,Europe/Dublin,53.3,-6.3;Frankfurt,Europe/Berlin,50.1,8.7;Geneva,Europe/Zurich,46.2,6.1;Halifax,America/Halifax,44.6,-63.6
Hanoi,Asia/Bangkok,21,105.8;Havana,America/Havana,23.1,-82.4;Helsinki,Europe/Helsinki,60.2,24.9;Hong Kong,Asia/Hong_Kong,22.3,114.2
Honolulu,Pacific/Honolulu,21.3,-157.9;Houston,America/Chicago,29.8,-95.4;Istanbul,Europe/Istanbul,41,29;Jakarta,Asia/Jakarta,-6.2,106.8
Jerusalem,Asia/Jerusalem,31.8,35.2;Johannesburg,Africa/Johannesburg,-26.2,28;Kabul,Asia/Kabul,34.5,69.2;Karachi,Asia/Karachi,24.9,67
Kathmandu,Asia/Kathmandu,27.7,85.3;Kolkata,Asia/Kolkata,22.6,88.4;Kuala Lumpur,Asia/Kuala_Lumpur,3.1,101.7;Kyiv,Europe/Kyiv,50.5,30.5
Lagos,Africa/Lagos,6.5,3.4;Lima,America/Lima,-12,-77;Lisbon,Europe/Lisbon,38.7,-9.1;London,Europe/London,51.5,-0.1
Los Angeles,America/Los_Angeles,34.1,-118.2;Madrid,Europe/Madrid,40.4,-3.7;Manila,Asia/Manila,14.6,121;Melbourne,Australia/Melbourne,-37.8,145
Mexico City,America/Mexico_City,19.4,-99.1;Miami,America/New_York,25.8,-80.2;Montreal,America/Toronto,45.5,-73.6;Moscow,Europe/Moscow,55.8,37.6
Mumbai,Asia/Kolkata,19.1,72.9;Nairobi,Africa/Nairobi,-1.3,36.8;New York,America/New_York,40.7,-74;Oslo,Europe/Oslo,59.9,10.8
Paris,Europe/Paris,48.9,2.4;Perth,Australia/Perth,-32,115.9;Philadelphia,America/New_York,40,-75.2;Phoenix,America/Phoenix,33.4,-112.1
Prague,Europe/Prague,50.1,14.4;Reykjavík,Atlantic/Reykjavik,64.1,-21.9;Rio de Janeiro,America/Sao_Paulo,-22.9,-43.2;Riyadh,Asia/Riyadh,24.7,46.7
Rome,Europe/Rome,41.9,12.5;San Francisco,America/Los_Angeles,37.8,-122.4;Santiago,America/Santiago,-33.4,-70.7;São Paulo,America/Sao_Paulo,-23.5,-46.6
Seattle,America/Los_Angeles,47.6,-122.3;Seoul,Asia/Seoul,37.6,127;Shanghai,Asia/Shanghai,31.2,121.5;Singapore,Asia/Singapore,1.3,103.8
Stockholm,Europe/Stockholm,59.3,18.1;Sydney,Australia/Sydney,-33.9,151.2;Taipei,Asia/Taipei,25,121.6;Tehran,Asia/Tehran,35.7,51.4
Tokyo,Asia/Tokyo,35.7,139.7;Toronto,America/Toronto,43.7,-79.4;Vancouver,America/Vancouver,49.3,-123.1;Vienna,Europe/Vienna,48.2,16.4
Warsaw,Europe/Warsaw,52.2,21;Washington DC,America/New_York,38.9,-77;Wellington,Pacific/Auckland,-41.3,174.8;Zurich,Europe/Zurich,47.4,8.5
`;

export const CITIES: City[] = DATA.trim()
  .split(/[;\n]/)
  .map((row) => {
    const [name, zone, lat, lon] = row.split(',');
    return { name: name!, zone: zone!, lat: Number(lat), lon: Number(lon) };
  });

export const MAX_CITIES = 12;

/** A first set: the local city if known, then three far-apart ones. */
export function defaultCities(zone: string): string[] {
  const local = CITIES.find((c) => c.zone === zone && c.zone.endsWith(c.name.replace(/ /g, '_'))) ?? CITIES.find((c) => c.zone === zone);
  const names = [local?.name, 'London', 'Tokyo', 'New York', 'Sydney'].filter((n): n is string => !!n);
  return [...new Set(names)].slice(0, 4);
}

export function parseCities(raw: unknown, zone: string): string[] {
  if (!Array.isArray(raw)) return defaultCities(zone);
  return [...new Set(raw)].filter((n): n is string => CITIES.some((c) => c.name === n)).slice(0, MAX_CITIES);
}
