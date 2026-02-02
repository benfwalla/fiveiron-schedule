import { BookingParams, TimeSlot } from '@/types/booking';
import { format, addDays } from 'date-fns';

export class FiveIronAPI {
  static async getAvailability(params: BookingParams): Promise<TimeSlot[]> {
    const url = new URL('/api/availability', window.location.origin);

    url.searchParams.append('locationId', params.locationId);
    url.searchParams.append('partySize', params.partySize.toString());
    url.searchParams.append('startDateTime', params.startDateTime);
    url.searchParams.append('endDateTime', params.endDateTime);

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
          'content-type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const data: TimeSlot[] = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching availability:', error);
      throw error;
    }
  }

  static async getAvailabilityForDateRange(
    locationId: string,
    partySize: number,
    startDate: Date,
    endDate: Date
  ): Promise<TimeSlot[]> {
    const params: BookingParams = {
      locationId,
      partySize,
      startDateTime: format(startDate, 'yyyy-MM-dd'),
      endDateTime: format(endDate, 'yyyy-MM-dd'),
    };

    return this.getAvailability(params);
  }

  static async getAvailabilityForSingleDay(
    locationId: string,
    partySize: number,
    date: Date
  ): Promise<TimeSlot[]> {
    return this.getAvailabilityForDateRange(locationId, partySize, date, date);
  }

  /**
   * Progressive loading: fetches availability and calls onProgress as results arrive.
   * All requests fire in parallel, with progress updates as each completes.
   */
  static async getAvailabilityForMultipleLocationsProgressive(
    locationIds: string[],
    partySize: number,
    startDate: Date,
    endDate: Date | undefined,
    onProgress: (slots: TimeSlot[], progress: { completed: number; total: number }) => void
  ): Promise<TimeSlot[]> {
    const effectiveEndDate = endDate || startDate;

    // Generate all dates in range
    const dates: Date[] = [];
    for (let d = new Date(startDate); d <= effectiveEndDate; d = addDays(d, 1)) {
      dates.push(new Date(d));
    }

    // Create all date+location combinations
    const requests = dates.flatMap(date =>
      locationIds.map(locationId => ({ date, locationId }))
    );

    const totalRequests = requests.length;
    let completedCount = 0;
    const allResults: TimeSlot[] = [];

    // Fire ALL requests in parallel, update progress as each completes
    const promises = requests.map(async ({ date, locationId }) => {
      const slots = await this.getAvailabilityForSingleDay(locationId, partySize, date);
      const enrichedSlots = slots.map(slot => ({
        ...slot,
        locationId,
        locationName: this.getLocationNameById(locationId)
      }));

      // Update progress as each request completes
      completedCount++;
      allResults.push(...enrichedSlots);
      onProgress([...allResults], { completed: completedCount, total: totalRequests });

      return enrichedSlots;
    });

    await Promise.all(promises);
    return allResults;
  }

  // Legacy method for backwards compatibility
  static async getAvailabilityForMultipleLocations(
    locationIds: string[],
    partySize: number,
    startDate: Date,
    endDate?: Date
  ): Promise<TimeSlot[]> {
    return this.getAvailabilityForMultipleLocationsProgressive(
      locationIds,
      partySize,
      startDate,
      endDate,
      () => {} // No-op progress callback
    );
  }

  private static getLocationNameById(locationId: string): string {
    // This is a simple lookup - in a real app you might want to import the locations
    const locationMap: Record<string, string> = {
      '4388c520-a4de-4d49-b812-e2cb4badf667': 'FiDi',
      '31f9eb4b-7fa7-4073-9c36-132b626c8b7e': 'Flatiron',
      'c71d765c-c7fd-4be7-aaba-2f3b21a91ba0': 'Grand Central',
      'd88353cb-4ec3-4477-b9dc-177692591b30': 'Herald Square',
      'e17214e1-28cb-4170-ab89-ea3532501251': 'Long Island City',
      '3e7541f4-535a-42ad-b5d2-32bc46ce859e': 'Upper East Side'
    };
    return locationMap[locationId] || 'Unknown';
  }
}
