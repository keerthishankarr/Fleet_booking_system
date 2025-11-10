import axios from 'axios';

const NHTSA_BASE_URL = 'https://vpic.nhtsa.dot.gov/api/vehicles';

export interface CarMake {
  Make_ID: number;
  Make_Name: string;
}

export interface CarModel {
  Make_ID: number;
  Make_Name: string;
  Model_ID: number;
  Model_Name: string;
}

interface NHTSAResponse<T> {
  Count: number;
  Message: string;
  SearchCriteria: string | null;
  Results: T[];
}

// Cache for makes to avoid repeated API calls
let makesCache: CarMake[] | null = null;

export const carDataApi = {
  /**
   * Get all car makes (manufacturers)
   * Results are cached after first fetch
   */
  async getMakes(): Promise<CarMake[]> {
    if (makesCache) {
      return makesCache;
    }

    try {
      const response = await axios.get<NHTSAResponse<CarMake>>(
        `${NHTSA_BASE_URL}/GetMakesForVehicleType/car?format=json`
      );

      makesCache = response.data.Results
        .filter(make => make.Make_Name) // Filter out entries without Make_Name
        .sort((a, b) => a.Make_Name.localeCompare(b.Make_Name));

      return makesCache;
    } catch (error) {
      console.error('Failed to fetch car makes:', error);
      throw new Error('Failed to load car manufacturers');
    }
  },

  /**
   * Get all models for a specific make
   * @param make - The manufacturer name
   */
  async getModels(make: string): Promise<CarModel[]> {
    if (!make) {
      return [];
    }

    try {
      const response = await axios.get<NHTSAResponse<CarModel>>(
        `${NHTSA_BASE_URL}/GetModelsForMake/${encodeURIComponent(make)}?format=json`
      );

      return response.data.Results
        .filter(model => model.Model_Name) // Filter out entries without Model_Name
        .sort((a, b) => a.Model_Name.localeCompare(b.Model_Name));
    } catch (error) {
      console.error(`Failed to fetch models for ${make}:`, error);
      throw new Error(`Failed to load models for ${make}`);
    }
  },

  /**
   * Clear the makes cache (useful for testing or force refresh)
   */
  clearCache() {
    makesCache = null;
  },
};

export default carDataApi;
