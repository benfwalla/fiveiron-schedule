import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { BookingFormData, Location } from "@/types/booking"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Form state persistence utilities
const FORM_STORAGE_KEY = 'fiveiron-form-state'

interface StoredFormData {
  locationIds: string[]
  partySize: number
  duration: number
  lateNightDeal: boolean
  isMultiLocationMode: boolean
  selectedDateType: 'today' | 'next-7-days' | 'next-14-days'
}

export function saveFormState(formData: BookingFormData, isMultiLocationMode: boolean, selectedDateType: 'today' | 'next-7-days' | 'next-14-days') {
  if (typeof window === 'undefined') return
  
  try {
    const dataToStore: StoredFormData = {
      locationIds: formData.locations.map(loc => loc.id),
      partySize: formData.partySize,
      duration: formData.duration,
      lateNightDeal: formData.lateNightDeal,
      isMultiLocationMode,
      selectedDateType
    }
    
    console.log('Saving form state:', dataToStore)
    localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(dataToStore))
  } catch (error) {
    console.warn('Failed to save form state:', error)
  }
}

export function loadFormState(availableLocations: Location[]): {
  formData: Partial<BookingFormData>
  isMultiLocationMode: boolean
  selectedDateType: 'today' | 'next-7-days' | 'next-14-days'
} | null {
  if (typeof window === 'undefined') return null
  
  try {
    const stored = localStorage.getItem(FORM_STORAGE_KEY)
    console.log('Loading form state from localStorage:', stored)
    
    if (!stored) {
      console.log('No stored form state found')
      return null
    }
    
    const data: StoredFormData = JSON.parse(stored)
    console.log('Parsed stored data:', data)
    
    // Validate and map location IDs to actual location objects
    const locations = data.locationIds
      .map(id => availableLocations.find(loc => loc.id === id))
      .filter((loc): loc is Location => loc !== undefined)
    
    console.log('Mapped locations:', locations)
    
    if (locations.length === 0) {
      console.log('No valid locations found in stored data')
      return null
    }
    
    const result = {
      formData: {
        location: locations[0],
        locations,
        partySize: data.partySize,
        duration: data.duration,
        lateNightDeal: data.lateNightDeal
      },
      isMultiLocationMode: data.isMultiLocationMode,
      selectedDateType: data.selectedDateType
    }
    
    console.log('Returning loaded form state:', result)
    return result
  } catch (error) {
    console.warn('Failed to load form state:', error)
    return null
  }
}

export function clearFormState() {
  if (typeof window === 'undefined') return
  
  try {
    localStorage.removeItem(FORM_STORAGE_KEY)
  } catch (error) {
    console.warn('Failed to clear form state:', error)
  }
}
