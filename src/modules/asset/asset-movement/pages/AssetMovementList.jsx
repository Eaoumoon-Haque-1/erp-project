/** @file API-backed list controller for Asset Movement. */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { assetMovementApi } from '../api/assetMovementApi'
import { mapAssetMovementFromApi } from '../data/assetMovementApiMapper'
import {
  loadAssetMovementReferences,
  MOVEMENT_TYPE_OPTIONS,
} from '../data/assetMovementOptions'

const basePath = '/asset/asset-movement'

const columns = [
  { key: 'ASSET_DISPLAY', label: 'Asset Name', render: (val) => val || '-' },
  {
    key: 'MOVEMENT_TYPE',
    label: 'Movement Type',
    render: (val) => (
      <span className={'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200'}>
        {val || '-'}
      </span>
    ),
  },
  { key: 'P_ALLOCATION_REF_NAME', label: 'Current Allocation', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_TYPE', label: 'New Allocation Type', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_REF_NAME', label: 'New Allocation Ref', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_DATE', label: 'Movement Date', render: (val) => val || '-' },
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

function AssetMovementList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [references, setReferences] = useState({})
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      loadAssetMovementReferences(sessionBusinessUnitId, sessionGroupId),
      assetMovementApi.list(sessionBusinessUnitId),
    ])
      .then(([refs, records]) => {
        if (!active) return
        setReferences(refs)
        setRows((records || []).map((r) => mapAssetMovementFromApi(r, refs)))
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load Asset Movements.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [sessionBusinessUnitId, sessionGroupId])

  const filters = useMemo(
    () => [
      {
        key: 'ASSET_BOOK_ID',
        label: 'Filter by Asset Name',
        placeholder: '--Select Asset--',
        searchable: true,
        options: references.assetOptions || [],
        matches: (row, value) => {
          if (!value) return true
          return String(row.ASSET_BOOK_ID) === String(value)
        },
      },
      {
        key: 'MOVEMENT_TYPE',
        label: 'Filter by Movement Type',
        placeholder: '--Select Movement Type--',
        options: MOVEMENT_TYPE_OPTIONS,
        matches: (row, value) => {
          if (!value) return true
          return String(row.MOVEMENT_TYPE || '').toLowerCase() === String(value).toLowerCase()
        },
      },
      {
        key: 'STATUS',
        label: 'Filter by Status',
        placeholder: '--Search by Status--',
        options: [
          { label: 'Active', value: '1' },
          { label: 'Inactive', value: '0' },
        ],
      },
    ],
    [references.assetOptions],
  )

  const handleDelete = async (row) => {
    try {
      await assetMovementApi.remove(row.ID)
      setRows((current) => current.filter((item) => item.ID !== row.ID))
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to delete Asset Movement.'))
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const nextStatus = row.STATUS === '1' ? '0' : '1'
      const updated = await assetMovementApi.changeStatus(row.ID, Number(nextStatus))
      setRows((current) =>
        current.map((item) =>
          item.ID === row.ID ? mapAssetMovementFromApi(updated, references) : item,
        ),
      )
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to update status.'))
    }
  }

  return (
    <ListPage
      title={'Asset Movement List'}
      createLabel={'New'}
      createTo={`${basePath}/create`}
      filters={filters}
      columns={columns}
      rows={rows}
      loading={loading}
      message={message}
      renderActions={(row) => (
        <ListRowActions
          row={row}
          onView={() => navigate(`${basePath}/${row.ID}/view`)}
          onEdit={() => navigate(`${basePath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default AssetMovementList
