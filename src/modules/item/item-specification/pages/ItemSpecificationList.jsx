/**
 * @file Item Specification List page.
 * Displays all item specifications with individual search options, filters, and row actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { itemSpecificationApi } from '../api/itemSpecificationApi'
import { mapItemSpecificationFromApi, mapItemSpecificationToApi } from '../data/itemSpecificationApiMapper'

const listPath = '/item/item-specification'
const createPath = `${listPath}/create`

const columns = [
  {
    key: 'SPEC_CODE',
    label: 'Specification Code',
    render: (value) => (
      <span className={'font-mono font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded'}>
        {value || '-'}
      </span>
    ),
  },
  {
    key: 'SPEC_NAME',
    label: 'Specification Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'SORT_ORDER',
    label: 'Sort Order',
    render: (value) => <span className={'font-mono text-gray-700'}>{value ?? '-'}</span>,
  },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={[
          'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none',
          String(value) === '1' ? 'bg-emerald-600 text-white' : 'bg-gray-400 text-white',
        ].join(' ')}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function ItemSpecificationList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    const params = {}
    if (sessionBuId) params.buId = sessionBuId
    if (sessionBgId) params.bgId = sessionBgId

    itemSpecificationApi
      .list(params)
      .then((data) => {
        if (!active) return
        setRows(Array.isArray(data) ? data.map((d) => mapItemSpecificationFromApi(d)) : [])
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load item specifications.'))
        setRows([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionBuId, sessionBgId])

  const handleDelete = async (row) => {
    try {
      await itemSpecificationApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete item specification.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await itemSpecificationApi.update(row.ID, mapItemSpecificationToApi(updated))
      setRows((items) =>
        items.map((item) => (item.ID === row.ID ? { ...item, STATUS: newStatus } : item)),
      )
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to change status.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const specNameOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.SPEC_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const specCodeOptions = useMemo(() => {
    const codes = Array.from(new Set(rows.map((r) => r.SPEC_CODE).filter(Boolean))).sort()
    return codes.map((code) => ({ value: code, label: code }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'SPEC_NAME',
        label: 'Search by Specification Name',
        placeholder: '--Select/Write Specification Name--',
        searchable: true,
        options: specNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.SPEC_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'SPEC_CODE',
        label: 'Search by Specification Code',
        placeholder: '--Select/Write Specification Code--',
        searchable: true,
        options: specCodeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return (
            String(row.SPEC_CODE ?? '').toLowerCase().includes(q) ||
            String(row.SPAC_CODE ?? '').toLowerCase().includes(q)
          )
        },
      },
      {
        key: 'STATUS',
        label: 'Status',
        placeholder: '--Select Status--',
        options: [
          { value: '1', label: 'Active' },
          { value: '0', label: 'Inactive' },
        ],
        matches: (row, value) => {
          if (value === '' || value == null) return true
          return String(row.STATUS) === String(value)
        },
      },
    ],
    [specNameOptions, specCodeOptions],
  )

  return (
    <ListPage
      title={'Item Specification'}
      createLabel={'Create New'}
      createTo={createPath}
      loading={loading}
      filters={filters}
      columns={columns}
      rows={rows}
      renderActions={(row) => (
        <ListRowActions
          row={row}
          entityName={'Item Specification'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default ItemSpecificationList
