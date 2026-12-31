/**
 * @file GPS Information Edit page (mirrors ItemSpecificationEdit).
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { buildAuditActorMaps } from '../../components/AttendanceCrudShared'
import { gpsInformationsApi } from '../api/gpsInformationApi'
import GpsInformationForm from '../components/GpsInformationForm'
import { mapGpsInformationFromApi, mapGpsInformationToApi } from '../data/gpsInformationApiMapper'
import {
  initialGpsInformationValues,
  validateGpsInformation,
} from '../validation/gpsInformationValidation'

const listPath = '/hris/attendance-settings/gps-information'

function GpsInformationEdit() {
  const { gpsInformationId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialGpsInformationValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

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
        mapsRef.current = { userMap, empMap }
        setOriginalRecord(record)
        const mapped = mapGpsInformationFromApi(record, userMap, empMap)
        setValues({
          ...mapped,
          BG_ID: mapped.BG_ID || sessionGroupId || '1',
          BU_ID: mapped.BU_ID || sessionBuId || '1',
        })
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
  }, [gpsInformationId, sessionGroupId, sessionBuId])

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleValidate = () => {
    const validation = validateGpsInformation(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return false
    }
    setErrors({})
    return true
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!handleValidate()) return

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapGpsInformationToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await gpsInformationsApi.update(gpsInformationId, payload)
      showSuccess('GPS Information updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update GPS information.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapGpsInformationFromApi(
        originalRecord,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues({
        ...mapped,
        BG_ID: mapped.BG_ID || sessionGroupId || '1',
        BU_ID: mapped.BU_ID || sessionBuId || '1',
      })
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit GPS Information'}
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
      title={'Edit GPS Information'}
      subtitle={`Editing location: ${values.LOCATION_NAME || gpsInformationId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <GpsInformationForm
        values={values}
        errors={errors}
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default GpsInformationEdit
