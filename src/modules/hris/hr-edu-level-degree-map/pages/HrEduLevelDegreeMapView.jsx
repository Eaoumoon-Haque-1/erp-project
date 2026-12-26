/** @file Standard read-only HrEduLevelDegreeMap view page. */
import ApiRecordViewPage from '../../../../components/shared/ApiRecordViewPage'
import { getRecordStatus } from '../../../../utils/recordValues'
import { hrEduLevelsApi } from '../../hr-edu-level/api/hrEduLevelApi'
import { hrEduLevelDegreeMapsApi } from '../api/hrEduLevelDegreeMapApi'

const basePath = '/hris/employee-settings/hr-edu-level-degree-map'

const viewConfig = {
  title: 'Degree & Education Mapping View',
  param: 'hrEduLevelDegreeMapId',
  listTo: basePath,
  editTo: (id) => `${basePath}/${id}/edit`,
  loader: async (id) => {
    const [degree, levels] = await Promise.all([
      hrEduLevelDegreeMapsApi.get(id),
      hrEduLevelsApi.list().catch(() => []),
    ])
    const levelId = degree?.hrEduLevelId ?? degree?.levelOfEduId
    const matched = (Array.isArray(levels) ? levels : []).find(
      (level) => String(level.id) === String(levelId),
    )
    return {
      ...degree,
      levelOfEducationName: matched?.eduLevelName ?? matched?.levelOfEdu,
    }
  },
  fields: [
    { label: 'Level of Education', key: 'levelOfEducationName' },
    { label: 'Degree Name', key: 'degreeName' },
    { label: 'Short Name', key: 'shortName' },
    { label: 'Sort Order', key: 'sortOrder' },
    { label: 'Status', value: getRecordStatus, type: 'status' },
  ],
}

function HrEduLevelDegreeMapView() {
  return <ApiRecordViewPage {...viewConfig} />
}

export default HrEduLevelDegreeMapView
