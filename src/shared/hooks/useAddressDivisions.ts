import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { locationService } from '../api/endpoints/checkoutApi';
import type { LocationOption, NewShippingAddress } from '../api/dto/checkout.dto';

export function useAddressDivisions(address: Pick<NewShippingAddress, 'provinceCode' | 'districtCode' | 'wardCode'>) {
  // Failure is intentionally latched until the component is remounted, matching the saved-address UI.
  const [loadFailed, setLoadFailed] = useState(false);
  const load = async (operation: () => Promise<LocationOption[]>, signal: AbortSignal, ignoreUnauthorized = false) => {
    try {
      return await operation();
    } catch (error) {
      if (!signal.aborted && (!ignoreUnauthorized || !axios.isAxiosError(error) || error.response?.status !== 401)) {
        setLoadFailed(true);
      }
      throw error;
    }
  };
  const options = { retry: false, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false } as const;
  const provincesQuery = useQuery({
    ...options, queryKey: ['address-divisions', 'provinces'],
    queryFn: ({ signal }) => load(() => locationService.getProvinces(signal), signal),
  });
  const provinces = provincesQuery.data ?? [];
  const province = provinces.find((item) => item.code === address.provinceCode);
  const districtsQuery = useQuery({
    ...options, queryKey: ['address-divisions', 'districts', province?.code], enabled: Boolean(province),
    queryFn: ({ signal }) => load(() => locationService.getDistricts(province!.code, signal), signal, true),
  });
  const districts = province ? districtsQuery.data ?? [] : [];
  const district = districts.find((item) => item.code === address.districtCode);
  const wardsQuery = useQuery({
    ...options, queryKey: ['address-divisions', 'wards', district?.code], enabled: Boolean(district),
    queryFn: ({ signal }) => load(() => locationService.getWards(district!.code, signal), signal, true),
  });
  const wards = district ? wardsQuery.data ?? [] : [];
  const ward = wards.find((item) => item.code === address.wardCode);
  return { provinces, districts, wards, province, district, ward, loadFailed };
}
