/** @file Read-only HR Education Level details loaded from the API. */
import ApiRecordViewPage from '../../../../components/shared/ApiRecordViewPage'
import { getRecordStatus } from '../../../../utils/recordValues'
import { hrEduLevelsApi } from '../api/hrEduLevelApi'

const basePath = '/hris/employee-settings/hr-edu-level'

const viewConfig = {
  title: 'Level of Education View',
  param: 'hrEduLevelId',
  listTo: basePath,
  editTo: (id) => `${basePath}/${id}/edit`,
  loader: hrEduLevelsApi.get,
  fields: [
    { label: 'Level of Education', key: 'eduLevelName' },
    { label: 'Short Name', key: 'shortName' },
    { label: 'Sort Order', key: 'sortOrder' },
    { label: 'Status', value: getRecordStatus, type: 'status' },
  ],
}

function HrEduLevelView() {
  return <ApiRecordViewPage {...viewConfig} />
}

export default HrEduLevelView
