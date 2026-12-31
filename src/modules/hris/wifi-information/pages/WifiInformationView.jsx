/**
 * @file WiFi Information View page (mirrors ItemSpecificationView).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { buildAuditActorMaps } from '../../components/AttendanceCrudShared'
import { wifiInformationsApi } from '../api/wifiInformationApi'
import WifiInformationForm from '../components/WifiInformationForm'
import { mapWifiInformationFromApi } from '../data/wifiInformationApiMapper'
import { initialWifiInformationValues } from '../validation/wifiInformationValidation'

const listPath = '/hris/attendance-settings/wifi-information'

function WifiInformationView() {
  const { wifiInformationId } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialWifiInformationValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      wifiInformationsApi.get(wifiInformationId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const { userMap, empMap } = buildAuditActorMaps(users, employees)
        const mapped = mapWifiInformationFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load WiFi information.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [wifiInformationId])

  if (loading) {
    return (
      <FormPage
        title={'WiFi Information Details'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading WiFi information...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'WiFi Information Details'}
      subtitle={`Viewing WiFi: ${values.WIFI_NAME || wifiInformationId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <WifiInformationForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        isEdit={false}
        onEdit={() => navigate(`${listPath}/${wifiInformationId}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default WifiInformationView
