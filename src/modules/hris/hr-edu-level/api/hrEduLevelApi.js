/** @file HR Education Level (hr_edu_level) endpoint contract. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/hr-edu-levels'
const crud = createCrudApi(RESOURCE_PATH)

export const hrEduLevelsApi = {
  ...crud,

  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),

  syncBatch: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/batch-sync`, payload)),
}

export default hrEduLevelsApi
