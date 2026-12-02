'use client';

import { useCallback, useState } from 'react';
import type { LatLng } from '@/types/api';

const PRECISE: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 8000,
  maximumAge: 60000,
};

const APPROXIMATE: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 15000,
  maximumAge: 300000,
};

const MESSAGES: Record<number, string> = {
  1: 'Permissão de localização negada. Libere a localização deste site nas configurações do navegador.',
  2: 'Seu dispositivo não informou a localização. No Windows, ative em Configurações > Privacidade e segurança > Localização e reinicie o navegador.',
  3: 'Não conseguimos sua localização a tempo. Tente de novo ou busque um endereço.',
};

const FALLBACK_MESSAGE =
  'Não foi possível obter sua localização. Tente de novo ou busque um endereço.';

function getPosition(options: PositionOptions) {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function errorCode(cause: unknown) {
  return typeof cause === 'object' && cause !== null && 'code' in cause
    ? Number(cause.code)
    : 0;
}

async function currentPosition() {
  try {
    return await getPosition(PRECISE);
  } catch (cause) {
    if (errorCode(cause) === 1) throw cause;
    return getPosition(APPROXIMATE);
  }
}

export function useUserLocation() {
  const [location, setLocation] = useState<LatLng | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = useCallback(async (): Promise<LatLng | null> => {
    if (!('geolocation' in navigator)) {
      setError('Seu navegador não permite obter a localização.');
      return null;
    }

    setIsLocating(true);
    setError(null);

    try {
      const { coords } = await currentPosition();
      const position = { lat: coords.latitude, lng: coords.longitude };
      setLocation(position);
      return position;
    } catch (cause) {
      setError(MESSAGES[errorCode(cause)] ?? FALLBACK_MESSAGE);
      return null;
    } finally {
      setIsLocating(false);
    }
  }, []);

  return { location, isLocating, error, locate };
}
