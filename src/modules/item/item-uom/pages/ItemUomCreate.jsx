/** @file API-backed create controller for Item Unit of Measure (UOM). */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { itemUomsApi } from '../api/itemUomApi'
import ItemUomForm from '../components/ItemUomForm'
import { mapItemUomFromApi, mapItemUomToApi } from '../data/itemUomApiMapper'
import {
  ITEM_UOM_TABLE,
  createInitialItemUomValues,
  validateItemUom,
} from '../validation/itemUomValidation'

const listPath = '/item/item-uom'
const fieldMap = { unitName: 'UNIT_NAME', sortOrder: 'SORT_ORDER', status: 'STATUS' }

function ItemUomCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const { canList } = useMenuPermissions(listPath)
  const sessionGroupId = String(session?.bgId ?? '')
  const sessionBusinessUnitId = String(session?.buId ?? '')
  const unitNameRef = useRef(null)
  const createInitialValues = () =>
    createInitialItemUomValues({
      businessGroupId: sessionGroupId,
      businessUnitId: sessionBusinessUnitId,
    })
  const [values, setValues] = useState(createInitialValues)
  const [errors, setErrors] = useState({})
  const [existingRecords, setExistingRecords] = useState([])
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    itemUomsApi
      .list(sessionBusinessUnitId)
      .then((records) => {
        if (!active) return
        setExistingRecords(records.map((record) => mapItemUomFromApi(record)))
        setValues((current) => ({ ...current, SORT_ORDER: getNextSortOrder(records) }))
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load existing Units of Measure.'))
      })
    return () => {
      active = false
    }
  }, [sessionBusinessUnitId])

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? (checked ? '1' : '0') : value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateItemUom(values, existingRecords)
    setValues(result.values)
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      await itemUomsApi.create(
        mapItemUomToApi(result.values, {
          bgId: sessionGroupId,
          buId: sessionBusinessUnitId,
        }),
      )
      if (canList) {
        navigate(listPath)
      } else {
        handleReset()
      }
    } catch (error) {
      setMessage(applyApiFormErrors(error, setErrors, 'Unable to create Unit of Measure.', fieldMap))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({ ...createInitialValues(), SORT_ORDER: getNextSortOrder(existingRecords) })
    setErrors({})
    setMessage('')
    requestAnimationFrame(() => unitNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'Unit of Measure (UOM) Create'}
      listTo={canList ? listPath : undefined}
      backTo={canList ? listPath : undefined}
      backLabel={'Back to List'}
      tableName={ITEM_UOM_TABLE}
      submitLabel={'Save'}
      hideActions
      onSubmit={handleSubmit}
      onReset={handleReset}
      message={message}
      submitting={submitting}
    >
      <ItemUomForm
        values={values}
        errors={errors}
        submitLabel={'Save'}
        submitting={submitting}
        unitNameRef={unitNameRef}
        onChange={handleChange}
      />
    </FormPage>
  )
}

export default ItemUomCreate
