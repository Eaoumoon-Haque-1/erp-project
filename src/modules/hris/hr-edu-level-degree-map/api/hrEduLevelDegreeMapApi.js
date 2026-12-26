/** @file HR Education Level Degree Map (hr_edu_level_degree_map) endpoint contract. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/hr-edu-level-degree-maps'

export const hrEduLevelDegreeMapsApi = {
  ...createCrudApi(RESOURCE_PATH),
  list: (hrEduLevelId) =>
    unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params: hrEduLevelId ? { hrEduLevelId } : undefined,
      }),
    ),
  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),
  syncBatch: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/batch-sync`, payload)),
}

export default hrEduLevelDegreeMapsApi
