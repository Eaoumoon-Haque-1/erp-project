/**
 * @file Asset Book Register View page.
 * Displays read-only asset basic information, asset allocation, and audit log block.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import PageHeader from '../../../../components/shared/PageHeader'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { businessGroupsApi } from '../../../super-admin/business-group/api/businessGroupApi'
import { businessUnitsApi } from '../../../super-admin/business-unit/api/businessUnitApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { assetBookRegisterApi } from '../api/assetBookRegisterApi'
import { mapAssetBookRegisterFromApi } from '../data/assetBookRegisterApiMapper'
import { loadAssetBookRegisterReferences } from '../data/assetBookRegisterOptions'
import { normalizeWarGuarApplicable } from '../../../procure-to-pay/purchase-order/data/purchaseOrderApiMapper'

const listPath = '/asset/asset-book-register'

function formatAuditDateTime(value) {
  if (!value) return '-'
  let date
  if (Array.isArray(value)) {
    const [year, month = 1, day = 1, hour = 0, minute = 0, second = 0] = value
    date = new Date(year, month - 1, day, hour, minute, second)
  } else {
    const normalized = typeof value === 'string' && value.includes(' ') && !value.includes('T')
      ? value.replace(' ', 'T')
      : value
    date = new Date(normalized)
  }
  if (Number.isNaN(date.getTime())) return String(value)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const time = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  return `${day}/${month}/${year} ${time}`
}

function AssetBookRegisterView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      assetBookRegisterApi.get(id),
      businessGroupsApi.list().catch(() => []),
      businessUnitsApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(async ([item, groups, units, users, employees]) => {
        if (!active) return

        const groupMap = new Map((groups || []).map((g) => [String(g.id), g.groupName]))
        const unitMap = new Map((units || []).map((u) => [String(u.id), u.businessUnit]))
        const userMap = new Map(
          (users || []).map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '').trim()
            const display = code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        const references = await loadAssetBookRegisterReferences(item.buId, item.bgId).catch(
          () => ({}),
        )

        if (!active) return
        setRecord(
          mapAssetBookRegisterFromApi(item, references, userMap, empMap, groupMap, unitMap),
        )
      })
      .catch((error) => {
        if (!active) return
        getApiErrorMessage(error, 'Unable to load Asset Book Register.')
        navigate(listPath, { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, navigate])

  if (loading) {
    return (
      <div className={'erp-list-page'}>
        <PageHeader
          title={'Asset Book Register Details'}
          actionLabel={'Back to List'}
          actionTo={listPath}
          actionVariant={'secondary'}
        />
        <section className={'erp-form-card p-8 text-center text-gray-500'}>
          Loading asset book register details...
        </section>
      </div>
    )
  }

  if (!record) return null

  return (
    <div className={'erp-list-page'}>
      <PageHeader
        title={'Asset Book Register Details'}
        actionLabel={'Back to List'}
        actionTo={listPath}
        actionVariant={'secondary'}
        actions={[
          {
            label: 'Create New',
            to: `${listPath}/create`,
            variant: 'secondary',
          },
          {
            label: 'Edit',
            to: `${listPath}/${id}/edit`,
            variant: 'primary',
          },
        ]}
      />

      <section className={'erp-form-card space-y-4'}>
        {/* Section 1: Asset Basic Information (4 Columns) */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Asset Basic Information
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs'}>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset No</span>
              <span className={'font-semibold text-teal-800 text-sm'}>
                {record.ASSET_NO || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Item</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ASSET_ITEM_NAME || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Owner</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ASSET_OWNER_NAME || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Is Set Item ?</span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                  Number(record.IS_SET_ITEM) === 1
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                }`}
              >
                {Number(record.IS_SET_ITEM) === 1 ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Asset Allocation (4 Columns) */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Asset Allocation
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs'}>
            <div>
              <span className={'block text-gray-400 font-medium'}>Allocation Type</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ALLOCATION_TYPE || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>
                {String(record.ALLOCATION_TYPE || '').toLowerCase().includes('location')
                  ? 'Location Name'
                  : String(record.ALLOCATION_TYPE || '').toLowerCase().includes('department')
                    ? 'Department Name'
                    : 'Employee Name'}
              </span>
              <span className={'font-semibold text-gray-800'}>
                {record.ALLOCATION_REF_NAME || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Usages Status</span>
              <span className={'font-semibold text-gray-800'}>
                {record.USAGE_STATUS || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Condition</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ASSET_CONDITION || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Status</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ASSET_STATUS || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Allocation Date</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ALLOCATION_DATE || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Status</span>
              <span
                className={[
                  'inline-flex rounded-[4px] px-[6px] py-[2px] text-[11px] font-bold leading-none text-white',
                  record.STATUS === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
                ].join(' ')}
              >
                {record.STATUS === '1' ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Purchase Information (4 Columns) */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Purchase Information
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs'}>
            <div data-column={'PURCHASE_MRR_ID'}>
              <span className={'block text-gray-400 font-medium'}>MRR No</span>
              <span className={'font-semibold text-gray-800'}>
                {record.MR_NO || (record.PURCHASE_MRR_ID ? `MRR #${record.PURCHASE_MRR_ID}` : '-')}
              </span>
            </div>
            <div data-column={'PURCHASE_ORDER_NO'}>
              <span className={'block text-gray-400 font-medium'}>Purchase Order No</span>
              <span className={'font-semibold text-gray-800'}>
                {record.PURCHASE_ORDER_NO || '-'}
              </span>
            </div>
            <div data-column={'SUPPLIER_ID'}>
              <span className={'block text-gray-400 font-medium'}>Supplier</span>
              <span className={'font-semibold text-gray-800'}>
                {record.SUPPLIER_NAME || '-'}
              </span>
            </div>
            <div data-column={'RECEIVED_DATE'}>
              <span className={'block text-gray-400 font-medium'}>Asset Received Date</span>
              <span className={'font-semibold text-gray-800'}>
                {record.RECEIVED_DATE || '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Asset Item Specification */}
        {Number(record.IS_SET_ITEM) === 1 && (
          <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
            <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Asset Item Specification
              </h3>
            </div>

            <div className={'overflow-x-auto rounded border border-gray-200'}>
              <table className={'w-full border-collapse text-xs'}>
                <thead>
                  <tr className={'bg-gray-600 text-white'}>
                    <th className={'w-12 px-2.5 py-2 text-center font-semibold border-r border-gray-500'}>
                      #
                    </th>
                    <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                      Item Name
                    </th>
                    <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                      Item Specifications
                    </th>
                    <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                      Specifications Value
                    </th>
                    <th className={'px-3 py-2 text-center font-semibold border-r border-gray-500'}>
                      Facility Applicable
                    </th>
                    <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                      {(() => {
                        const specs = Array.isArray(record.ITEM_SPECIFICATIONS)
                          ? record.ITEM_SPECIFICATIONS
                          : []
                        const hasW = specs.some(
                          (r) =>
                            normalizeWarGuarApplicable(r?.IS_WAR_GUAR_APPLICABLE) === 'Warranty',
                        )
                        const hasG = specs.some(
                          (r) =>
                            normalizeWarGuarApplicable(r?.IS_WAR_GUAR_APPLICABLE) === 'Guarantee',
                        )
                        if (hasW && !hasG) return 'Warranty Details'
                        if (hasG && !hasW) return 'Guarantee Details'
                        return 'Warranty / Guarantee Details'
                      })()}
                    </th>
                    <th className={'w-28 px-3 py-2 text-center font-semibold border-r border-gray-500'}>
                      No. of Days
                    </th>
                    <th className={'w-28 px-3 py-2 text-left font-semibold'}>
                      Required
                    </th>
                  </tr>
                </thead>
                <tbody className={'divide-y divide-gray-200'}>
                  {!Array.isArray(record.ITEM_SPECIFICATIONS) ||
                  record.ITEM_SPECIFICATIONS.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className={'px-3 py-4 text-center text-gray-500 bg-gray-50/60'}
                      >
                        No specifications available.
                      </td>
                    </tr>
                  ) : (
                    record.ITEM_SPECIFICATIONS.map((row, index) => {
                      const warGuarType = normalizeWarGuarApplicable(row.IS_WAR_GUAR_APPLICABLE)
                      const isApplicable =
                        warGuarType === 'Warranty' || warGuarType === 'Guarantee'
                      return (
                      <tr
                        key={row.key || `${row.ITEM_NAME}-${row.SPEC_NAME}-${index}`}
                        className={'bg-white'}
                      >
                        <td className={'px-2.5 py-2 text-center font-medium text-gray-700 border-r border-gray-200'}>
                          {index + 1}
                        </td>
                        <td className={'px-3 py-2 font-medium text-gray-800 border-r border-gray-200'}>
                          {row.ITEM_NAME || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.SPEC_NAME || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.SPEC_VALUE || '-'}
                        </td>
                        <td className={'px-3 py-2 text-center font-medium text-gray-800 border-r border-gray-200'}>
                          {warGuarType}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 whitespace-pre-wrap break-words border-r border-gray-200'}>
                          {isApplicable ? row.WAR_GUAR_DETAILS || '-' : '-'}
                        </td>
                        <td className={'px-3 py-2 text-center text-gray-800 border-r border-gray-200'}>
                          {isApplicable &&
                          row.WAR_GUAR_NO_OF_DAYS !== '' &&
                          row.WAR_GUAR_NO_OF_DAYS != null
                            ? row.WAR_GUAR_NO_OF_DAYS
                            : '-'}
                        </td>
                        <td className={'px-3 py-2 font-medium text-gray-800'}>
                          {String(row.IS_REQUIRED ?? '1') === '1' ? 'Yes' : 'No'}
                        </td>
                      </tr>
                    )})
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section 5: Warranty Information */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Warranty Information
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs'}>
            <div>
              <span className={'block text-gray-400 font-medium'}>Warranty Coverage</span>
              <span
                className={[
                  'inline-flex rounded-[4px] px-[6px] py-[2px] text-[11px] font-bold leading-none text-white',
                  String(record.WAR_COVERAGE || '').toLowerCase() === 'yes' ||
                  String(record.WAR_COVERAGE) === '1'
                    ? 'bg-[#32c497]'
                    : 'bg-gray-400',
                ].join(' ')}
              >
                {String(record.WAR_COVERAGE || '').toLowerCase() === 'yes' ||
                String(record.WAR_COVERAGE) === '1'
                  ? 'Yes'
                  : 'No'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Warranty Provider Type</span>
              <span className={'font-semibold text-gray-800'}>
                {record.WAR_PROVIDER_TYPE || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Warranty Provider Name</span>
              <span className={'font-semibold text-gray-800'}>
                {record.WAR_PROVIDER_SUPPLIER_NAME || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Warranty Reference No.</span>
              <span className={'font-semibold text-gray-800'}>
                {record.WAR_REF_NO || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Warranty Terms</span>
              <span className={'font-semibold text-gray-800'}>
                {record.WAR_TERMS || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Warranty Status</span>
              <span className={'font-semibold text-gray-800'}>
                {record.WAR_STATUS || '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 6: Guarantee Information */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Guarantee Information
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs'}>
            <div>
              <span className={'block text-gray-400 font-medium'}>Guarantee Coverage</span>
              <span
                className={[
                  'inline-flex rounded-[4px] px-[6px] py-[2px] text-[11px] font-bold leading-none text-white',
                  String(record.GUAR_COVERAGE || '').toLowerCase() === 'yes' ||
                  String(record.GUAR_COVERAGE) === '1'
                    ? 'bg-[#32c497]'
                    : 'bg-gray-400',
                ].join(' ')}
              >
                {String(record.GUAR_COVERAGE || '').toLowerCase() === 'yes' ||
                String(record.GUAR_COVERAGE) === '1'
                  ? 'Yes'
                  : 'No'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Guarantee Provider Type</span>
              <span className={'font-semibold text-gray-800'}>
                {record.GUAR_PROVIDER_TYPE || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Guarantee Provider Name</span>
              <span className={'font-semibold text-gray-800'}>
                {record.GUAR_PROVIDER_SUPPLIER_NAME || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Guarantee Reference No.</span>
              <span className={'font-semibold text-gray-800'}>
                {record.GUAR_REF_NO || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Guarantee Terms</span>
              <span className={'font-semibold text-gray-800'}>
                {record.GUAR_TERMS || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Guarantee Status</span>
              <span className={'font-semibold text-gray-800'}>
                {record.GUAR_STATUS || '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 7: Asset Accounting */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Asset Accounting
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs'}>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Value</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ASSET_VALUE != null && record.ASSET_VALUE !== '' ? record.ASSET_VALUE : '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Salvage Value</span>
              <span className={'font-semibold text-gray-800'}>
                {record.SALVAGE_VALUE != null && record.SALVAGE_VALUE !== ''
                  ? record.SALVAGE_VALUE
                  : '0.00'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Depriciable Value</span>
              <span className={'font-semibold text-gray-800'}>
                {record.DEPRICIATION_VALUE != null && record.DEPRICIATION_VALUE !== ''
                  ? record.DEPRICIATION_VALUE
                  : '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Depriciation Method</span>
              <span className={'font-semibold text-gray-800'}>
                {record.DEPRICIATION_METHOD_NAME || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Depriciation Rate</span>
              <span className={'font-semibold text-gray-800'}>
                {record.DEPRICIATION_RATE || '-'}
              </span>
            </div>
          </div>

          <div
            className={
              'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs pt-2 border-t border-gray-100'
            }
          >
            <div>
              <span className={'block text-gray-400 font-medium'}>Depriciation Frequency</span>
              <span className={'font-semibold text-gray-800'}>
                {record.DEPRICIATION_FREQUENCY || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Useful Life</span>
              <span className={'font-semibold text-gray-800'}>
                {record.USEFUL_LIFE != null && record.USEFUL_LIFE !== ''
                  ? `${record.USEFUL_LIFE} Months`
                  : '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Depriciation Start Date</span>
              <span className={'font-semibold text-gray-800'}>
                {record.DEPRICIATION_START_DATE || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Depriciation End Date</span>
              <span className={'font-semibold text-gray-800'}>
                {record.DEPRICIATION_END_DATE || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Depriciation Status</span>
              <span className={'font-semibold text-gray-800'}>
                {record.DEPRICIATION_STATUS || 'Not Started'}
              </span>
            </div>
          </div>

          <div
            className={
              'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs pt-2 border-t border-gray-100'
            }
          >
            <div>
              <span className={'block text-gray-400 font-medium'}>Accumulated Depriciation</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ACCUMULATED_DEPRICIATION != null && record.ACCUMULATED_DEPRICIATION !== ''
                  ? record.ACCUMULATED_DEPRICIATION
                  : '0.00'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Book Value</span>
              <span className={'font-semibold text-gray-800'}>
                {record.ASSET_BOOK_VALUE != null && record.ASSET_BOOK_VALUE !== ''
                  ? record.ASSET_BOOK_VALUE
                  : '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Approval Status</span>
              <span
                className={[
                  'inline-flex rounded-[4px] px-[6px] py-[2px] text-[11px] font-bold leading-none text-white',
                  (record.ASSET_APPROVAL_STATUS || '').toLowerCase() === 'approved'
                    ? 'bg-[#32c497]'
                    : (record.ASSET_APPROVAL_STATUS || '').toLowerCase() === 'rejected'
                      ? 'bg-[#fa5c70]'
                      : 'bg-amber-500',
                ].join(' ')}
              >
                {record.ASSET_APPROVAL_STATUS || 'Pending'}
              </span>
            </div>
            <div className={'hidden lg:block'} />
            <div className={'hidden lg:block'} />
          </div>
        </div>

        {/* Section 8: Allocation History */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Allocation History
            </h3>
          </div>

          <div className={'overflow-x-auto rounded border border-gray-200'}>
            <table className={'w-full border-collapse text-xs'}>
              <thead>
                <tr className={'bg-gray-600 text-white'}>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    Allocation Type
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    References Name
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    Usages Status
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    Asset Condition
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    From Date
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    To Date
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    Duration
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    Asset Status
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold'}>
                    Active Status
                  </th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-200'}>
                {(!record.ALLOCATION_HISTORY || record.ALLOCATION_HISTORY.length === 0) ? (
                  <tr>
                    <td
                      colSpan={9}
                      className={'px-3 py-4 text-center text-gray-500 bg-gray-50/60'}
                    >
                      No allocation history found.
                    </td>
                  </tr>
                ) : (
                  record.ALLOCATION_HISTORY.map((row, index) => {
                    const isActiveRow = String(row.STATUS ?? row.status ?? '1') === '1'
                    return (
                      <tr
                        key={row.key || row.ID || index}
                        className={'bg-white hover:bg-gray-50/70'}
                      >
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.ALLOCATION_TYPE || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200 font-medium'}>
                          {row.REFERENCE_NAME || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.USAGES_STATUS || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.ASSET_CONDITION || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.FROM_DATE || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.TO_DATE || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.DURATION || '-'}
                        </td>
                        <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                          {row.ASSET_STATUS || '-'}
                        </td>
                        <td className={'px-3 py-2'}>
                          <span
                            className={`inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white ${
                              isActiveRow ? 'bg-[#32c497]' : 'bg-[#fa5c70]'
                            }`}
                          >
                            {isActiveRow ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 9: Remarks History */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Remarks History
            </h3>
          </div>

          <div className={'overflow-x-auto rounded border border-gray-200'}>
            <table className={'w-full border-collapse text-xs'}>
              <thead>
                <tr className={'bg-gray-600 text-white'}>
                  <th className={'w-40 px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    Remarks Date
                  </th>
                  <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                    Remarks
                  </th>
                  <th className={'w-60 px-3 py-2 text-left font-semibold'}>
                    Remarks Sources
                  </th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-200'}>
                {(!record.REMARKS_HISTORY || record.REMARKS_HISTORY.length === 0) ? (
                  <tr>
                    <td
                      colSpan={3}
                      className={'px-3 py-4 text-center text-gray-500 bg-gray-50/60'}
                    >
                      No remarks history found.
                    </td>
                  </tr>
                ) : (
                  record.REMARKS_HISTORY.map((row, index) => (
                    <tr
                      key={row.key || row.ID || index}
                      className={'bg-white hover:bg-gray-50/70'}
                    >
                      <td className={'px-3 py-2 text-gray-800 border-r border-gray-200 whitespace-nowrap'}>
                        {row.REMARKS_DATE || '-'}
                      </td>
                      <td className={'px-3 py-2 text-gray-800 border-r border-gray-200'}>
                        {row.REMARKS_IN_DETAILS || '-'}
                      </td>
                      <td className={'px-3 py-2 text-gray-800'}>
                        {row.REMARKS_SOURCES || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log Block */}
        <div className={'bg-white p-3.5 rounded border border-gray-200 shadow-xs'}>
          <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Audit Log :
              </h3>
            </div>
            <span
              data-column={'STATUS'}
              className={[
                'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
                String(record.STATUS ?? '1') === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
              ].join(' ')}
            >
              {String(record.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className={'space-y-3 text-xs'}>
            {/* Row 1: Created Audit Info */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div
                data-column={'CREATED_USER_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created By (User):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {record.CREATED_USER_NAME || record.CREATED_USER_ID || '-'}
                </span>
              </div>

              <div
                data-column={'CREATED_EMP_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created By (Employee):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {record.CREATED_EMP_NAME || record.CREATED_EMP_ID || '-'}
                </span>
              </div>

              <div
                data-column={'CREATED_DATETIME'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created At:
                </span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(record.CREATED_DATETIME)}
                </span>
              </div>

              <div
                data-column={'CREATED_APP'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created From:
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {record.CREATED_APP || '-'}
                </span>
              </div>
            </div>

            {/* Row 2: Updated Audit Info */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div
                data-column={'UPDATED_USER_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated By (User):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {record.UPDATED_USER_NAME || record.UPDATED_USER_ID || '-'}
                </span>
              </div>

              <div
                data-column={'UPDATED_EMP_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated By (Employee):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {record.UPDATED_EMP_NAME || record.UPDATED_EMP_ID || '-'}
                </span>
              </div>

              <div
                data-column={'UPDATED_DATETIME'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated At:
                </span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(record.UPDATED_DATETIME)}
                </span>
              </div>

              <div
                data-column={'UPDATED_APP'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated From:
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {record.UPDATED_APP || '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default AssetBookRegisterView
