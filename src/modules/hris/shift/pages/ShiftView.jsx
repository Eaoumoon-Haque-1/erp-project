/** @file Read-only Shift View matching the Shift Entry/Edit layout and Audit Log card. */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { businessUnitsApi } from '../../../super-admin/business-unit/api/businessUnitApi'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import {
  AttendanceAuditLogCard,
  AttendanceFormActions,
  buildAuditActorMaps,
} from '../../components/AttendanceCrudShared'
import { shiftsApi } from '../api/shiftApi'
import ShiftForm from '../components/ShiftForm'
import { mapShiftFromApi } from '../data/shiftApiMapper'
import { createInitialShiftValues } from '../validation/shiftValidation'

const listPath = '/hris/attendance-settings/shift'

function ShiftView() {
  const { shiftId } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(createInitialShiftValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      shiftsApi.get(shiftId),
      businessUnitsApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, units, users, employees]) => {
        if (!active) return
        const buNames = new Map(
          (Array.isArray(units) ? units : []).map((unit) => [String(unit.id), unit.businessUnit]),
        )
        const { userMap, empMap } = buildAuditActorMaps(users, employees)
        const mapped = mapShiftFromApi(record, buNames, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load Shift.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [shiftId])

  if (loading) {
    return (
      <FormPage
        title={'Shift View'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading shift details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Shift View'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
      afterActions={
        auditLog ? (
          <div className={'mt-5'}>
            <AttendanceAuditLogCard auditLog={auditLog} status={values.STATUS} />
          </div>
        ) : null
      }
    >
      <div className={'space-y-5'}>
        <ShiftForm values={values} readOnly={true} />
        <AttendanceFormActions
          readOnly={true}
          editLabel={'Edit Shift'}
          onEdit={() => navigate(`${listPath}/${shiftId}/edit`)}
          onCancel={() => navigate(listPath)}
        />
      </div>
    </FormPage>
  )
}

export default ShiftView
