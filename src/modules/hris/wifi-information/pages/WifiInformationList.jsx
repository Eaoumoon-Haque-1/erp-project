/**
 * @file WiFi Information List page (mirrors ItemSpecificationList).
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { wifiInformationsApi } from '../api/wifiInformationApi'
import { mapWifiInformationFromApi, mapWifiInformationToApi } from '../data/wifiInformationApiMapper'

const listPath = '/hris/attendance-settings/wifi-information'
const bulkCreatePath = `${listPath}/bulk-create`

const columns = [
  {
    key: 'WIFI_NAME',
    label: 'WiFi Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'MAC_ADDRESS',
    label: 'MAC Address',
    render: (value) => <span className={'font-mono text-gray-700'}>{value || '-'}</span>,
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

function WifiInformationList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const isAdmin = session?.isAdmin !== false
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAdmin && (!sessionBgId || !sessionBuId)) {
      setRows([])
      setLoading(false)
      return undefined
    }

    let active = true
    setLoading(true)

    wifiInformationsApi
      .list(isAdmin ? { scoped: true } : { scoped: true, bgId: sessionBgId, buId: sessionBuId })
      .then((data) => {
        if (!active) return
        const raw = Array.isArray(data) ? data : []
        const scoped = isAdmin
          ? raw
          : raw.filter(
              (d) =>
                String(d.bgId ?? '') === sessionBgId
                && String(d.buId ?? '') === sessionBuId,
            )
        const mapped = scoped
          .map((d) => mapWifiInformationFromApi(d))
          .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load WiFi information.'))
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
      await wifiInformationsApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete WiFi information.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = {
        ...row,
        BG_ID: sessionBgId || row.BG_ID || '1',
        BU_ID: sessionBuId || row.BU_ID || '1',
        STATUS: newStatus,
      }
      await wifiInformationsApi.update(row.ID, mapWifiInformationToApi(updated))
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID
            ? { ...item, BG_ID: updated.BG_ID, BU_ID: updated.BU_ID, STATUS: newStatus }
            : item,
        ),
      )
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to change status.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const wifiNameOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.WIFI_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const macOptions = useMemo(() => {
    const macs = Array.from(new Set(rows.map((r) => r.MAC_ADDRESS).filter(Boolean))).sort()
    return macs.map((mac) => ({ value: mac, label: mac }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'WIFI_NAME',
        label: 'Search by WiFi Name',
        placeholder: '--Select/Write WiFi Name--',
        searchable: true,
        hidePlaceholderOption: true,
        options: wifiNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.WIFI_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'MAC_ADDRESS',
        label: 'Search by MAC Address',
        placeholder: '--Select/Write MAC Address--',
        searchable: true,
        hidePlaceholderOption: true,
        options: macOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.MAC_ADDRESS ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'STATUS',
        label: 'Status',
        placeholder: '--Select Status--',
        hidePlaceholderOption: true,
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
    [wifiNameOptions, macOptions],
  )

  return (
    <ListPage
      title={'WiFi Information'}
      actions={[{ label: 'Bulk Entry', to: bulkCreatePath, variant: 'primary' }]}
      loading={loading}
      filters={filters}
      hideFilterPlaceholderOptions
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
      totalCountPosition={'top-left'}
      columns={columns}
      rows={rows}
      renderActions={(row) => (
        <ListRowActions
          row={row}
          entityName={'WiFi Information'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default WifiInformationList
