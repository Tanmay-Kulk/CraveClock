import { NextResponse } from "next/server";

import type { RestaurantPlace } from "@/hooks/use-gastronomy-store";

const PLACES_SEARCH_URL =
  "https://places.googleapis.com/v1/places:searchText";

const FIELD_MASK =
  "places.id,places.displayName,places.formattedAddress,places.rating,places.googleMapsUri,places.location";

const LOCATION_BIAS_RADIUS_METERS = 5000;

interface PlacesRequestBody {
  query?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  includedType?: unknown;
}

interface GooglePlacesSearchResponse {
  places?: GooglePlace[];
}

interface GooglePlace {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  rating?: number;
  googleMapsUri?: string;
  location?: { latitude?: number; longitude?: number };
}

function parseCoordinate(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function mapGooglePlace(place: GooglePlace): RestaurantPlace | null {
  const id = place.id;
  const displayText = place.displayName?.text;
  const languageCode = place.displayName?.languageCode;
  const formattedAddress = place.formattedAddress;
  const googleMapsUri = place.googleMapsUri;
  const latitude = place.location?.latitude;
  const longitude = place.location?.longitude;

  if (
    !id ||
    !displayText ||
    !languageCode ||
    !formattedAddress ||
    !googleMapsUri ||
    latitude === undefined ||
    longitude === undefined
  ) {
    return null;
  }

  return {
    id,
    displayName: {
      text: displayText,
      languageCode,
    },
    formattedAddress,
    ...(place.rating !== undefined ? { rating: place.rating } : {}),
    googleMapsUri,
    location: {
      latitude,
      longitude,
    },
  };
}

export async function POST(request: Request) {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Google Places API key is not configured on the server." },
      { status: 503 },
    );
  }

  try {
    let body: PlacesRequestBody;

    try {
      body = (await request.json()) as PlacesRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    const query = typeof body.query === "string" ? body.query.trim() : "";
    const latitude = parseCoordinate(body.latitude);
    const longitude = parseCoordinate(body.longitude);
    const includedType =
      typeof body.includedType === "string" && body.includedType.trim() !== ""
        ? body.includedType.trim()
        : undefined;

    if (!query) {
      return NextResponse.json(
        { error: "query is required and must be a non-empty string." },
        { status: 400 },
      );
    }

    if (latitude === null || longitude === null) {
      return NextResponse.json(
        {
          error:
            "latitude and longitude are required and must be valid numbers.",
        },
        { status: 400 },
      );
    }

    if (
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { error: "latitude or longitude is out of valid range." },
        { status: 400 },
      );
    }

    const searchBody: Record<string, unknown> = {
      textQuery: query,
      locationBias: {
        circle: {
          center: {
            latitude,
            longitude,
          },
          radius: LOCATION_BIAS_RADIUS_METERS,
        },
      },
    };

    if (includedType) {
      searchBody.includedType = includedType;
    }

    const placesResponse = await fetch(PLACES_SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify(searchBody),
    });

    if (!placesResponse.ok) {
      const errorBody = await placesResponse.text();

      console.error(
        "[places] Google Places API error:",
        placesResponse.status,
        errorBody,
      );

      return NextResponse.json(
        { error: "Google Places API request failed." },
        { status: 502 },
      );
    }

    const data = (await placesResponse.json()) as GooglePlacesSearchResponse;
    const places = (data.places ?? [])
      .map(mapGooglePlace)
      .filter((place): place is RestaurantPlace => place !== null);

    return NextResponse.json(places);
  } catch (error) {
    console.error("[places] Unexpected error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while searching for places." },
      { status: 500 },
    );
  }
}
