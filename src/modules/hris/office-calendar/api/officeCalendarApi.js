/** @file Office Calendar CRUD endpoint contract with optional list filters. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

export const officeCalendarsApi = {
  ...createCrudApi('/office-calendars'),
  list: ({ bgId, buId, year, scoped } = {}) => unwrapApiResponse(apiClient.get('/office-calendars', {
    params: {
      ...(bgId ? { bgId } : {}),
      ...(buId ? { buId } : {}),
      ...(year ? { year } : {}),
      ...(scoped ? { scoped: true } : {}),
    },
  })),
}
