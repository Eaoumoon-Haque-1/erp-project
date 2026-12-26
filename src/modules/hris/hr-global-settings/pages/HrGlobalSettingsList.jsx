/**
 * @file HRIS Global Settings List page (mirrors DepartmentList).
 * Strictly displays records matching the logged-in user's bg_id and bu_id.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { hrGlobalSettingsApi } from '../api/hrGlobalSettingsApi'
import {
  mapHrGlobalSettingsFromApi,
  mapHrGlobalSettingsToApi,
} from '../data/hrGlobalSettingsApiMapper'
import {
  HR_GLOBAL_SETTINGS_CATEGORY_LABELS,
  HR_GLOBAL_SETTINGS_CATEGORY_OPTIONS,
} from '../validation/hrGlobalSettingsValidation'

const listPath = '/hris/employee-settings/hr-global-settings'
const createPath = `${listPath}/create`
const setupDataPath = `${listPath}/setup-data`

const columns = [
  {
    key: 'CATEGORY',
    label: 'Category',
    render: (value) => (
      <span className={'font-medium text-gray-800'}>
        {HR_GLOBAL_SETTINGS_CATEGORY_LABELS[String(value || '').toUpperCase()] || value || '-'}
      </span>
    ),
  },
  {
    key: 'CATEGORY_CODE',
    label: 'Category Code',
    render: (value) => <span className={'font-mono text-gray-700'}>{value || '-'}</span>,
  },
  {
    key: 'CATEGORY_VALUE',
    label: 'Category Value',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'CATEGORY_VALUE_CODE',
    label: 'Category Value Code',
    render: (value) => <span className={'font-mono text-gray-700'}>{value || '-'}</span>,
  },
  {
    key: 'SHORT_NAME',
    label: 'Short Name',
    render: (value) => <span className={'font-medium text-gray-700'}>{value || '-'}</span>,
  },
  {
    key: 'IS_DATE_FIELD_REQUIRED',
    label: 'Date Required?',
    render: (value, row) => {
      const required = String(value) === '1'
      if (!required) {
        return <span className={'text-xs text-gray-500'}>No</span>
      }
      return (
        <span className={'text-xs font-medium text-gray-800'}>
          Yes{row?.DATE_FIELD_LABEL ? ` (${row.DATE_FIELD_LABEL})` : ''}
        </span>
      )
    },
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

function HrGlobalSettingsList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    if (!sessionBgId || !sessionBuId) {
      setRows([])
      setLoading(false)
      return () => {
        active = false
      }
    }

    hrGlobalSettingsApi
      .list({ bgId: sessionBgId, buId: sessionBuId })
      .then((data) => {
        if (!active) return
        const mapped = Array.isArray(data)
          ? data
              .filter(
                (d) =>
                  String(d.bgId ?? '') === sessionBgId &&
                  String(d.buId ?? '') === sessionBuId,
              )
              .map((d) => mapHrGlobalSettingsFromApi(d))
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load HRIS Global Settings.'))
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
      await hrGlobalSettingsApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete HRIS Global Settings record.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = {
        ...row,
        BG_ID: sessionBgId || row.BG_ID,
        BU_ID: sessionBuId || row.BU_ID,
        STATUS: newStatus,
      }
      await hrGlobalSettingsApi.update(row.ID, mapHrGlobalSettingsToApi(updated))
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

  const categoryOptions = useMemo(() => {
    const known = new Set(HR_GLOBAL_SETTINGS_CATEGORY_OPTIONS.map((opt) => opt.value.toUpperCase()))
    const dynamicExtras = Array.from(
      new Set(
        rows
          .map((r) => String(r.CATEGORY || '').trim())
          .filter((v) => v && !known.has(v.toUpperCase()) && !HR_GLOBAL_SETTINGS_CATEGORY_LABELS[v]),
      ),
    ).map((value) => ({ value, label: HR_GLOBAL_SETTINGS_CATEGORY_LABELS[value] || value }))
    return [...HR_GLOBAL_SETTINGS_CATEGORY_OPTIONS, ...dynamicExtras]
  }, [rows])

  const categoryCodeOptions = useMemo(() => {
    const codes = Array.from(new Set(rows.map((r) => r.CATEGORY_CODE).filter(Boolean))).sort()
    return codes.map((code) => ({ value: code, label: code }))
  }, [rows])

  const categoryValueOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.CATEGORY_VALUE).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const categoryValueCodeOptions = useMemo(() => {
    const codes = Array.from(new Set(rows.map((r) => r.CATEGORY_VALUE_CODE).filter(Boolean))).sort()
    return codes.map((code) => ({ value: code, label: code }))
  }, [rows])

  const shortNameOptions = useMemo(() => {
    const shorts = Array.from(new Set(rows.map((r) => r.SHORT_NAME).filter(Boolean))).sort()
    return shorts.map((name) => ({ value: name, label: name }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'CATEGORY',
        label: 'Category',
        placeholder: '--Select Category--',
        hidePlaceholderOption: true,
        options: categoryOptions,
        matches: (row, value) => {
          if (!value) return true
          const rowCat = String(row.CATEGORY ?? '').trim()
          const rowLabel = HR_GLOBAL_SETTINGS_CATEGORY_LABELS[rowCat] || rowCat
          const filterLabel = HR_GLOBAL_SETTINGS_CATEGORY_LABELS[value] || value
          return (
            rowCat.toUpperCase() === String(value).toUpperCase() ||
            rowLabel.toUpperCase() === String(filterLabel).toUpperCase()
          )
        },
      },
      {
        key: 'CATEGORY_CODE',
        label: 'Search by Category Code',
        placeholder: '--Select/Write Category Code--',
        searchable: true,
        hidePlaceholderOption: true,
        options: categoryCodeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.CATEGORY_CODE ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'CATEGORY_VALUE',
        label: 'Search by Category Value',
        placeholder: '--Select/Write Category Value--',
        searchable: true,
        hidePlaceholderOption: true,
        options: categoryValueOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.CATEGORY_VALUE ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'CATEGORY_VALUE_CODE',
        label: 'Search by Category Value Code',
        placeholder: '--Select/Write Category Value Code--',
        searchable: true,
        hidePlaceholderOption: true,
        options: categoryValueCodeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.CATEGORY_VALUE_CODE ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'SHORT_NAME',
        label: 'Search by Short Name',
        placeholder: '--Select/Write Short Name--',
        searchable: true,
        hidePlaceholderOption: true,
        options: shortNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.SHORT_NAME ?? '').toLowerCase().includes(q)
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
    [categoryOptions, categoryCodeOptions, categoryValueOptions, categoryValueCodeOptions, shortNameOptions],
  )

  return (
    <ListPage
      title={'HRIS Global Settings'}
      actions={[
        { label: 'Global Settings Data', to: setupDataPath, variant: 'secondary' },
        { label: 'Create New', to: createPath, variant: 'primary' },
      ]}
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
          entityName={'HRIS Global Settings'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default HrGlobalSettingsList
