/**
 * @file Controlled WiFi Information Form (mirrors ItemSpecificationForm layout).
 */
import { useId } from 'react'
import {
  AttendanceAuditLogCard,
  AttendanceFormActions,
  attendanceInputClass,
} from '../../components/AttendanceCrudShared'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className={'text-xs text-rose-600 mt-1 font-medium'}>
      {message}
    </p>
  )
}

function WifiInformationForm({
  values,
  errors = {},
  auditLog = null,
  submitting = false,
  readOnly = false,
  isEdit = false,
  onChange = () => {},
  onSubmit = () => {},
  onReset,
  onEdit,
  onCancel,
}) {
  const formId = useId()

  return (
    <div className={'space-y-5 max-w-4xl'}>
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'grid grid-cols-1 sm:grid-cols-2 gap-4'}>
          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              WiFi Name<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={values.WIFI_NAME || '-'}
                readOnly
                className={attendanceInputClass(null, true)}
              />
            ) : (
              <input
                type={'text'}
                value={values.WIFI_NAME || ''}
                maxLength={100}
                onChange={(e) => onChange('WIFI_NAME', e.target.value)}
                placeholder={'Enter WiFi name'}
                className={attendanceInputClass(errors.WIFI_NAME, false)}
              />
            )}
            <FieldError id={`${formId}-wifi-err`} message={errors.WIFI_NAME} />
          </div>

          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              MAC Address<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={values.MAC_ADDRESS || '-'}
                readOnly
                className={attendanceInputClass(null, true)}
              />
            ) : (
              <input
                type={'text'}
                value={values.MAC_ADDRESS || ''}
                maxLength={100}
                onChange={(e) => onChange('MAC_ADDRESS', e.target.value)}
                placeholder={'AA:BB:CC:DD:EE:FF'}
                className={attendanceInputClass(errors.MAC_ADDRESS, false)}
              />
            )}
            <FieldError id={`${formId}-mac-err`} message={errors.MAC_ADDRESS} />
          </div>
        </div>

        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Is Active?
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={String(values.STATUS) === '1' ? 'Active' : 'Inactive'}
              readOnly
              className={attendanceInputClass(null, true)}
            />
          ) : (
            <div className={'flex items-center h-8'}>
              <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                <input
                  id={`${formId}-status`}
                  className={'erp-switch-control'}
                  type={'checkbox'}
                  role={'switch'}
                  name={'STATUS'}
                  checked={String(values.STATUS ?? '1') === '1'}
                  onChange={(e) => onChange('STATUS', e.target.checked ? '1' : '0')}
                />
                <span className={'text-xs font-medium text-gray-700 select-none'}>
                  {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                </span>
              </label>
            </div>
          )}
        </div>

        <AttendanceFormActions
          readOnly={readOnly}
          isEdit={isEdit}
          submitting={submitting}
          editLabel={'Edit WiFi Information'}
          onReset={onReset}
          onSubmit={onSubmit}
          onEdit={onEdit}
          onCancel={onCancel}
        />
      </div>

      <AttendanceAuditLogCard auditLog={auditLog} status={values.STATUS} />
    </div>
  )
}

export default WifiInformationForm
