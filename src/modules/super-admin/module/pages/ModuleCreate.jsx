/**
 * @file Module Create page (mirrors ItemSpecificationCreate).
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { modulesApi } from '../api/moduleApi'
import ModuleForm from '../components/ModuleForm'
import { mapModuleToApi } from '../data/moduleApiMapper'
import { initialModuleValues, validateModule } from '../validation/moduleValidation'

const listPath = '/super-admin/menu-creation/module'

function ModuleCreate() {
  const navigate = useNavigate()
  const moduleNameRef = useRef(null)
  const [values, setValues] = useState(initialModuleValues)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [autoSortOrder, setAutoSortOrder] = useState('1')

  // Fetch automatic sort order (+1 from previous)
  useEffect(() => {
    let active = true

    Promise.all([
      modulesApi.getNextCode().catch(() => null),
      modulesApi.list().catch(() => []),
    ]).then(([nextCodeRes, records]) => {
      if (!active) return

      let computedSortOrder = '1'
      if (nextCodeRes?.nextSortOrder != null) {
        computedSortOrder = String(Number(nextCodeRes.nextSortOrder))
      } else if (Array.isArray(records) && records.length > 0) {
        computedSortOrder = getNextSortOrder(records)
      }

      setAutoSortOrder(computedSortOrder)
      setValues((prev) => ({
        ...prev,
        SORT_ORDER: prev.SORT_ORDER || computedSortOrder,
      }))
    })

    return () => {
      active = false
    }
  }, [])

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

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    const validation = validateModule(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      requestAnimationFrame(() => moduleNameRef.current?.focus())
      return
    }
    setErrors({})

    setSubmitting(true)
    try {
      await modulesApi.create(mapModuleToApi(validation.values))
      showSuccess('Module created successfully.')
      navigate(listPath)
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to create module.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialModuleValues,
      SORT_ORDER: autoSortOrder,
    })
    setErrors({})
    requestAnimationFrame(() => moduleNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'Create Module'}
      subtitle={'Define a new module and sort order'}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <ModuleForm
        values={values}
        errors={errors}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        moduleNameRef={moduleNameRef}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default ModuleCreate
