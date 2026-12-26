/**
 * @file Leave Allocation View page (mirrors UserSetupView).
 * Displays read-only Leave Allocation details and Audit Log block.
 */
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { leaveAllocationsApi } from '../api/leaveAllocationApi'
import LeaveAllocationForm from '../components/LeaveAllocationForm'
import { mapLeaveAllocationFromApi } from '../data/leaveAllocationApiMapper'
import useLeaveAllocationOptions from '../hooks/useLeaveAllocationOptions'
import { initialLeaveAllocationValues } from '../validation/leaveAllocationValidation'

const listPath = '/hris/leave-settings/leave-allocation'
const createPath = `${listPath}/create`

function LeaveAllocationView() {
  const { leaveAllocationId } = useParams()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialLeaveAllocationValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!leaveAllocationId) return undefined
    let active = true

    leaveAllocationsApi
      .get(leaveAllocationId)
      .then((data) => {
        if (!active) return
        const mapped = mapLeaveAllocationFromApi(data)
        setValues(mapped)
        setAuditLog(mapped)
      })
      .catch((err) => {
        if (active) showError(getApiErrorMessage(err, 'Unable to load Leave Allocation record.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [leaveAllocationId])

  const options = useLeaveAllocationOptions({
    bgId: sessionGroupId || values.BG_ID || '1',
    buId: sessionBusinessUnitId || values.BU_ID || '1',
    preserveEmploymentTypeId: values.EMP_TYPE_ID,
    preserveLeaveTypeId: values.LEAVE_TYPE_ID,
  })

  if (loading) {
    return (
      <FormPage
        title={'View Leave Allocation'}
        backTo={listPath}
        backLabel={'Back to Leave Allocation'}
        hideActions
      >
        <div className={'p-6 text-center text-sm text-gray-500'}>
          Loading Leave Allocation details...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'View Leave Allocation'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={createPath}
      createLabel={'Create New'}
      actions={[
        {
          label: 'Edit',
          to: `${listPath}/${leaveAllocationId}/edit`,
          variant: 'primary',
        },
      ]}
      hideActions
    >
      <LeaveAllocationForm
        values={values}
        errors={{}}
        employeeTypeOptions={options.employeeTypeOptions}
        leaveTypeOptions={options.leaveTypeOptions}
        isEdit={true}
        readOnly={true}
        auditLog={auditLog}
      />
    </FormPage>
  )
}

export default LeaveAllocationView
