/**
 * @file GPS Information View page (mirrors ItemSpecificationView).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { buildAuditActorMaps } from '../../components/AttendanceCrudShared'
import { gpsInformationsApi } from '../api/gpsInformationApi'
import GpsInformationForm from '../components/GpsInformationForm'
import { mapGpsInformationFromApi } from '../data/gpsInformationApiMapper'
import { initialGpsInformationValues } from '../validation/gpsInformationValidation'

const listPath = '/hris/attendance-settings/gps-information'

function GpsInformationView() {
  const { gpsInformationId } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialGpsInformationValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      gpsInformationsApi.get(gpsInformationId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const { userMap, empMap } = buildAuditActorMaps(users, employees)
        const mapped = mapGpsInformationFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load GPS information.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [gpsInformationId])

  if (loading) {
    return (
      <FormPage
        title={'GPS Information Details'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading GPS information...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'GPS Information Details'}
      subtitle={`Viewing location: ${values.LOCATION_NAME || gpsInformationId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <GpsInformationForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        isEdit={false}
        onEdit={() => navigate(`${listPath}/${gpsInformationId}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default GpsInformationView
