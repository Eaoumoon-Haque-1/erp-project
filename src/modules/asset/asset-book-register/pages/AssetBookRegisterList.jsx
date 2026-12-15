/** @file API-backed list controller for Asset Book Register. */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { businessUnitsApi } from '../../../super-admin/business-unit/api/businessUnitApi'
import { assetBookRegisterApi } from '../api/assetBookRegisterApi'
import {
  mapAssetBookRegisterFromApi,
  mapAssetBookRegisterToApi,
} from '../data/assetBookRegisterApiMapper'
import { loadAssetBookRegisterReferences } from '../data/assetBookRegisterOptions'

const basePath = '/asset/asset-book-register'

const columns = [
  { key: 'ASSET_NO', label: 'Asset No', render: (val) => val || 'N/A' },
  { key: 'ASSET_ITEM_NAME', label: 'Asset Item' },
  { key: 'ALLOCATION_TYPE', label: 'Allocation Type', render: (val) => val || '-' },
  { key: 'ALLOCATION_REF_NAME', label: 'Allocation Ref', render: (val) => val || '-' },
  { key: 'USAGE_STATUS', label: 'Usages Status', render: (val) => val || '-' },
  {
    key: 'ASSET_APPROVAL_STATUS',
    label: 'Approval Status',
    render: (val) => {
      const statusText = val || 'Draft'
      const isApproved = statusText.toLowerCase() === 'approved'
      return (
        <span
          className={`inline-flex rounded-[5px] px-[6px] py-[3px] text-xs font-bold leading-none shadow-sm ${
            isApproved
              ? 'bg-emerald-600 text-white'
              : 'bg-amber-100 text-amber-800 border border-amber-300'
          }`}
        >
          {statusText}
        </span>
      )
    },
  },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={`inline-flex rounded-[5px] px-[5px] py-[3px] text-xs font-bold leading-none text-white shadow-sm ${
          String(value) === '1' ? 'bg-action-success' : 'bg-action-danger'
        }`}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function AssetBookRegisterList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const [resolvedGroupId, setResolvedGroupId] = useState(sessionGroupId)
  const [rows, setRows] = useState([])
  const [references, setReferences] = useState({})
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!sessionGroupId && sessionBusinessUnitId) {
      businessUnitsApi
        .get(sessionBusinessUnitId)
        .then((bu) => {
          if (bu?.bgId) {
            setResolvedGroupId(String(bu.bgId))
          }
        })
        .catch(() => {})
    }
  }, [sessionGroupId, sessionBusinessUnitId])

  const effectiveGroupId = resolvedGroupId || sessionGroupId

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      loadAssetBookRegisterReferences(sessionBusinessUnitId, effectiveGroupId),
      assetBookRegisterApi.list(sessionBusinessUnitId),
    ])
      .then(([refs, records]) => {
        if (!active) return
        setReferences(refs)
        const mapped = (records || []).map((r) => mapAssetBookRegisterFromApi(r, refs))
        setRows(mapped)
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load Asset Book Registers.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [sessionBusinessUnitId, effectiveGroupId])

  const assetNoOptions = useMemo(() => {
    const uniqueNos = Array.from(
      new Set((rows || []).map((r) => String(r.ASSET_NO || '').trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))
    return uniqueNos.map((no) => ({ value: no, label: no }))
  }, [rows])

  const { enteredAssetItemOptions, enteredAssetItemMap } = useMemo(() => {
    const labelById = new Map(
      (references.itemOptions || []).map((opt) => [String(opt.value), opt.label]),
    )
    const optionMap = new Map()
    ;(rows || []).forEach((row) => {
      const itemId = String(row.ASSET_ITEM_ID || '').trim()
      if (!itemId) return
      const rowBgId = String(row.BG_ID || '').trim()
      const rowBuId = String(row.BU_ID || '').trim()
      if (effectiveGroupId && rowBgId && rowBgId !== String(effectiveGroupId)) return
      if (sessionBusinessUnitId && rowBuId && rowBuId !== String(sessionBusinessUnitId)) return
      if (!optionMap.has(itemId)) {
        const masterRecord = references.itemMasterByIdMap?.get(itemId)
        const rawName = String(masterRecord?.itemName || masterRecord?.item_name || '').trim()
        const rawCode = String(masterRecord?.itemCode || masterRecord?.item_code || '').trim()
        const formattedFromMaster = rawName
          ? rawCode
            ? `${rawName} (${rawCode})`
            : rawName
          : rawCode
        const label =
          labelById.get(itemId) ||
          formattedFromMaster ||
          row.ASSET_ITEM_NAME ||
          `Item #${itemId}`
        optionMap.set(itemId, {
          value: itemId,
          label,
        })
      }
    })
    const sorted = Array.from(optionMap.values()).sort((a, b) => a.label.localeCompare(b.label))
    return { enteredAssetItemOptions: sorted, enteredAssetItemMap: optionMap }
  }, [rows, references.itemOptions, references.itemMasterByIdMap, effectiveGroupId, sessionBusinessUnitId])

  const filters = useMemo(
    () => [
      {
        key: 'ASSET_NO',
        label: 'Filter by Asset No',
        placeholder: '--Select/Write Asset No--',
        searchable: true,
        options: assetNoOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.ASSET_NO ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'ASSET_ITEM_ID',
        label: 'Filter by Asset Item',
        placeholder: '--Select/Write Asset Item--',
        searchable: true,
        options: enteredAssetItemOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          const rowItemId = String(row.ASSET_ITEM_ID ?? '').trim()
          if (rowItemId.toLowerCase() === q) return true
          const opt = enteredAssetItemMap.get(rowItemId)
          const display = String(opt?.label || row.ASSET_ITEM_NAME || '').toLowerCase()
          return display.includes(q)
        },
      },
      {
        key: 'ALLOCATION_TYPE',
        label: 'Filter by Allocation Type',
        placeholder: '--Select Allocation Type--',
        options: references.allocationTypeOptions || [],
        matches: (row, value) => {
          if (!value) return true
          return (
            String(row.ALLOCATION_TYPE || '').trim().toLowerCase() ===
            String(value).trim().toLowerCase()
          )
        },
      },
      {
        key: 'ALLOCATION_REF_ID',
        label: 'Filter by Allocation Ref',
        dependsOn: 'ALLOCATION_TYPE',
        searchable: true,
        disabledPlaceholder: '--Select Allocation Type First--',
        placeholder: (filterValues, disabled) => {
          if (disabled) return '--Select Allocation Type First--'
          const allocType = String(filterValues.ALLOCATION_TYPE || '').trim().toLowerCase()
          if (allocType.includes('store')) return '--Select/Write Store--'
          if (allocType.includes('location')) return '--Select/Write Location--'
          if (allocType.includes('department')) return '--Select/Write Department--'
          return '--Select/Write Employee--'
        },
        options: (filterValues) => {
          const allocType = String(filterValues.ALLOCATION_TYPE || '').trim().toLowerCase()
          if (!allocType) return []
          if (allocType.includes('store')) return references.storeOptions || []
          if (allocType.includes('location')) return references.locationOptions || []
          if (allocType.includes('department')) return references.departmentOptions || []
          return references.employeeOptions || []
        },
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          if (String(row.ALLOCATION_REF_ID ?? '').trim().toLowerCase() === q) return true
          return String(row.ALLOCATION_REF_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'ASSET_APPROVAL_STATUS',
        label: 'Filter by Approval Status',
        placeholder: '--Select Approval Status--',
        options: [
          { label: 'Draft', value: 'Draft' },
          { label: 'Approved', value: 'Approved' },
        ],
        matches: (row, value) => {
          if (!value) return true
          return (
            String(row.ASSET_APPROVAL_STATUS || 'Draft').trim().toLowerCase() ===
            String(value).trim().toLowerCase()
          )
        },
      },
      {
        key: 'STATUS',
        label: 'Filter by Active Status',
        placeholder: '--Select Active Status--',
        options: [
          { label: 'Active', value: '1' },
          { label: 'Inactive', value: '0' },
        ],
      },
    ],
    [
      assetNoOptions,
      enteredAssetItemOptions,
      enteredAssetItemMap,
      references.allocationTypeOptions,
      references.storeOptions,
      references.locationOptions,
      references.departmentOptions,
      references.employeeOptions,
    ],
  )

  const handleDelete = async (row) => {
    try {
      await assetBookRegisterApi.remove(row.ID)
      setRows((current) => current.filter((item) => item.ID !== row.ID))
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to delete Asset Book Register.'))
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const nextStatus = row.STATUS === '1' ? '0' : '1'
      const updated = await assetBookRegisterApi.changeStatus(row.ID, Number(nextStatus))
      setRows((current) =>
        current.map((item) =>
          item.ID === row.ID
            ? mapAssetBookRegisterFromApi(updated, references)
            : item,
        ),
      )
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to update status.'))
    }
  }

  const handleApprove = async (row) => {
    const confirmed = await confirmAction({
      title: 'Approve Asset Book Register?',
      text: 'Do you want to approve this Asset Book Register?',
    })
    if (!confirmed) return

    try {
      const updated = await assetBookRegisterApi.approve(row.ID)
      setRows((current) =>
        current.map((item) =>
          item.ID === row.ID
            ? mapAssetBookRegisterFromApi(updated, references)
            : item,
        ),
      )
      await showSuccess('Asset Book Register approved successfully.')
    } catch (error) {
      const errMsg = getApiErrorMessage(error, 'Unable to approve Asset Book Register.')
      setMessage(errMsg)
      await showError(errMsg)
    }
  }

  return (
    <ListPage
      title={'Asset Book Register List'}
      createLabel={'New'}
      createTo={`${basePath}/create`}
      filters={filters}
      hideFilterPlaceholderOptions
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
      columns={columns}
      rows={rows}
      loading={loading}
      message={message}
      renderActions={(row) => {
        const isApproved =
          String(row.ASSET_APPROVAL_STATUS || '').trim().toLowerCase() === 'approved'
        const isActive = String(row.STATUS ?? '1') === '1'
        const hasAllocationType = Boolean(String(row.ALLOCATION_TYPE || '').trim())
        const hasAllocationRef = Boolean(String(row.ALLOCATION_REF_ID || '').trim())
        const hasFromDate = Boolean(String(row.ALLOCATION_DATE || '').trim())
        const showApproveButton =
          hasAllocationType && hasAllocationRef && hasFromDate && !isApproved && isActive

        return (
          <div className={'inline-flex items-center gap-1'}>
            <ListRowActions
              row={row}
              onView={() => navigate(`${basePath}/${row.ID}/view`)}
              onEdit={() => navigate(`${basePath}/${row.ID}/edit`)}
              onDelete={handleDelete}
              onStatusChange={handleStatusChange}
            />
            {showApproveButton && (
              <button
                type={'button'}
                title={'Approve'}
                aria-label={'Approve'}
                onClick={() => handleApprove(row)}
                className={
                  'inline-flex h-6 items-center justify-center rounded px-2 py-[3px] text-xs font-semibold text-white bg-[#038b8d] shadow-sm transition hover:-translate-y-px hover:brightness-95 hover:shadow cursor-pointer'
                }
              >
                Approve
              </button>
            )}
          </div>
        )
      }}
    />
  )
}

export default AssetBookRegisterList
