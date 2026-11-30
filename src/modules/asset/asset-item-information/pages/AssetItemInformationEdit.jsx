/** @file API-backed Asset Item Information edit page. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { assetItemsApi } from '../api/assetItemApi'
import AssetItemInformationForm from '../components/AssetItemInformationForm'
import { mapAssetItemFromApi, mapAssetItemToApi } from '../data/assetItemApiMapper'
import {
  deriveAssetItemFields,
  getAssetItemReferences,
  loadAssetItemReferences,
} from '../data/assetItemInformationOptions'
import {
  ASSET_ITEM_TABLE,
  createInitialAssetItemSetRow,
  initialAssetItemInformationValues,
  validateAssetItemInformation,
} from '../validation/assetItemInformationValidation'

const listPath = '/asset/asset-item-information'
const categoryDerivedFields = ['CATEGORY_TYPE', 'DEPRI_METHOD', 'DEPRI_LIFE', 'DEPRI_PERCENTAGE', 'ASSET_OWNER']
const fieldMap = {
  assetNo: 'ASSET_NO',
  itemName: 'ITEM_NAME',
  itemGroupId: 'ITEM_GROUP',
  itemPieceOrSet: 'ITEM_PIECE_OR_SET',
  assetDepriCatId: 'ASSET_DEPRI_CATE_ID',
  uomId: 'UOM',
  status: 'STATUS',
}

function AssetItemInformationEdit() {
  const { assetItemId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? '')
  const sessionBusinessUnitId = String(session?.buId ?? '')
  const itemNameRef = useRef(null)
  const [values, setValues] = useState(initialAssetItemInformationValues)
  const [originalValues, setOriginalValues] = useState(initialAssetItemInformationValues)
  const [setRows, setSetRows] = useState([])
  const [originalSetRows, setOriginalSetRows] = useState([])
  const [auditLog, setAuditLog] = useState(null)
  const [errors, setErrors] = useState({})
  const [references, setReferences] = useState(() => getAssetItemReferences())
  const [existingRecords, setExistingRecords] = useState([])
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      loadAssetItemReferences(sessionBusinessUnitId, sessionGroupId),
      assetItemsApi.get(assetItemId),
      assetItemsApi.list(sessionBusinessUnitId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([loadedReferences, record, records, users, employees]) => {
        if (!active) return

        const userMap = new Map(
          (users || []).map((u) => {
            const id = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? id
            return [id, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const id = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display = code && name ? `${code}: ${name}` : code || name || id
            return [id, display]
          }),
        )

        const filteredReferences = {
          ...loadedReferences,
          assetItemOptions: (loadedReferences.assetItemOptions || []).filter(
            (opt) => String(opt.value) !== String(assetItemId),
          ),
        }
        const mapped = mapAssetItemFromApi(record, filteredReferences, userMap, empMap)
        const initialRows =
          Array.isArray(mapped.ITEM_SETS) && mapped.ITEM_SETS.length > 0
            ? mapped.ITEM_SETS.map((row, idx) =>
                createInitialAssetItemSetRow(row, idx + 1),
              )
            : [
                createInitialAssetItemSetRow(
                  {
                    BG_ID: sessionGroupId || mapped.BG_ID,
                    BU_ID: sessionBusinessUnitId || mapped.BU_ID,
                    ITEM_ID: '',
                  },
                  1,
                ),
              ]
        setReferences(filteredReferences)
        setValues(mapped)
        setOriginalValues(mapped)
        setSetRows(initialRows)
        setOriginalSetRows(initialRows)
        setAuditLog({
          CREATED_USER_ID: mapped.CREATED_USER_ID,
          CREATED_USER_NAME: mapped.CREATED_USER_NAME,
          CREATED_EMP_ID: mapped.CREATED_EMP_ID,
          CREATED_EMP_NAME: mapped.CREATED_EMP_NAME,
          CREATED_DATETIME: mapped.CREATED_DATETIME,
          CREATED_APP: mapped.CREATED_APP,
          UPDATED_USER_ID: mapped.UPDATED_USER_ID,
          UPDATED_USER_NAME: mapped.UPDATED_USER_NAME,
          UPDATED_EMP_ID: mapped.UPDATED_EMP_ID,
          UPDATED_EMP_NAME: mapped.UPDATED_EMP_NAME,
          UPDATED_DATETIME: mapped.UPDATED_DATETIME,
          UPDATED_APP: mapped.UPDATED_APP,
          STATUS: mapped.STATUS,
        })
        setExistingRecords(records
          .filter((item) => String(item.id) !== String(assetItemId))
          .map((item) => mapAssetItemFromApi(item, loadedReferences, userMap, empMap)))
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load Asset Item.'))
      })
    return () => { active = false }
  }, [assetItemId, sessionBusinessUnitId, sessionGroupId])

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    const nextValue = type === 'checkbox' ? (checked ? '1' : '0') : value
    setValues((current) => ({
      ...current,
      ...deriveAssetItemFields(name, nextValue, current, references),
    }))
    if (name === 'ASSET_NO') {
      setSetRows((prev) =>
        prev.map((r, idx) => ({
          ...r,
          ASSET_NO: nextValue
            ? `${nextValue}${String(r.SORT_ORDER || idx + 1).padStart(2, '0')}`
            : '',
        })),
      )
    }
    if (name === 'ITEM_PIECE_OR_SET' && nextValue === 'Set' && setRows.length === 0) {
      setSetRows([
        createInitialAssetItemSetRow(
          {
            BG_ID: sessionGroupId || values.BG_ID,
            BU_ID: sessionBusinessUnitId || values.BU_ID,
            ITEM_ID: '',
            ASSET_NO: values.ASSET_NO ? `${values.ASSET_NO}01` : '',
          },
          1,
        ),
      ])
    }
    setErrors((current) => {
      const next = { ...current, [name]: undefined }
      if (name === 'ASSET_DEPRI_CATE_ID') {
        categoryDerivedFields.forEach((field) => { next[field] = undefined })
      }
      if (name === 'ITEM_GROUP') next.ASSET_OWNER = undefined
      return next
    })
  }

  const handleSetRowChange = (index, field, value) => {
    setSetRows((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row
        if (typeof field === 'object' && field !== null) {
          return { ...row, ...field }
        }
        return { ...row, [field]: value }
      }),
    )
    setErrors((prev) => {
      const next = { ...prev, ITEM_SETS: undefined }
      if (typeof field === 'object' && field !== null) {
        Object.keys(field).forEach((k) => {
          delete next[`setRow_${index}_${k}`]
        })
      } else {
        delete next[`setRow_${index}_${field}`]
      }
      delete next[`setRow_${index}_ITEM_NAME`]
      delete next[`setRow_${index}_ITEM_ID`]
      return next
    })
  }

  const handleAddSetRow = () => {
    setSetRows((prev) => {
      const nextSort = prev.length + 1
      return [
        ...prev,
        createInitialAssetItemSetRow(
          {
            BG_ID: sessionGroupId || values.BG_ID,
            BU_ID: sessionBusinessUnitId || values.BU_ID,
            ITEM_ID: '',
            ASSET_NO: values.ASSET_NO
              ? `${values.ASSET_NO}${String(nextSort).padStart(2, '0')}`
              : '',
          },
          nextSort,
        ),
      ]
    })
    setErrors((prev) => ({ ...prev, ITEM_SETS: undefined }))
  }

  const handleRemoveSetRow = (index) => {
    setSetRows((prev) => {
      const filtered = prev.filter((_, i) => i !== index)
      return filtered.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(idx + 1),
        ASSET_NO: values.ASSET_NO
          ? `${values.ASSET_NO}${String(idx + 1).padStart(2, '0')}`
          : row.ASSET_NO,
      }))
    })
    setErrors({})
  }

  const handleReorderSetRows = (fromIndex, toIndex) => {
    setSetRows((prev) => {
      const next = [...prev]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      return next.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(idx + 1),
        ASSET_NO: values.ASSET_NO
          ? `${values.ASSET_NO}${String(idx + 1).padStart(2, '0')}`
          : row.ASSET_NO,
      }))
    })
    setErrors({})
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateAssetItemInformation(values, existingRecords, references, setRows)
    setValues({ ...values, ...result.values })
    setSetRows(result.setRows)
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid=true]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      await assetItemsApi.update(
        assetItemId,
        mapAssetItemToApi(
          result.values,
          {
            bgId: sessionGroupId || values.BG_ID,
            buId: sessionBusinessUnitId || values.BU_ID,
          },
          result.setRows,
        ),
      )
      navigate(listPath)
    } catch (error) {
      setMessage(applyApiFormErrors(error, setErrors, 'Unable to update Asset Item.', fieldMap))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setSetRows(originalSetRows)
    setErrors({})
    setMessage('')
    requestAnimationFrame(() => itemNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'Asset Item Information Edit'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={`${listPath}/create`}
      createLabel={'Create New'}
      tableName={ASSET_ITEM_TABLE}
      submitLabel={'Update'}
      hideActions
      onSubmit={handleSubmit}
      onReset={handleReset}
      message={message}
      submitting={submitting}
    >
      <AssetItemInformationForm
        values={values}
        errors={errors}
        references={references}
        setRows={setRows}
        auditLog={auditLog}
        submitLabel={'Update'}
        submitting={submitting}
        itemNameRef={itemNameRef}
        onChange={handleChange}
        onSetRowChange={handleSetRowChange}
        onAddSetRow={handleAddSetRow}
        onRemoveSetRow={handleRemoveSetRow}
        onReorderSetRows={handleReorderSetRows}
      />
    </FormPage>
  )
}

export default AssetItemInformationEdit
