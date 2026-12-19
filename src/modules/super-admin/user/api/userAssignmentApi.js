/** @file User-to-Employee and User-to-Business-Unit assignment contracts. */
import apiClient from '../../../../api/client'
import { unwrapApiResponse } from '../../../../api/createCrudApi'

export const userAssignmentsApi = {
  getEmployee: (userId) =>
    unwrapApiResponse(apiClient.get(`/users/${userId}/employee`)),
  getEmployeeHistory: (userId) =>
    unwrapApiResponse(apiClient.get(`/users/${userId}/employee-history`)),
  getActiveEmployeeAssignments: () =>
    unwrapApiResponse(apiClient.get('/users/assignments/employees')),
  getBusinessUnits: (userId) =>
    unwrapApiResponse(apiClient.get(`/users/${userId}/business-units`)),
  saveBusinessUnits: (userId, payload) =>
    unwrapApiResponse(apiClient.put(`/users/${userId}/business-units`, payload)),
}
