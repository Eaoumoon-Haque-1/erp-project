/**
 * @file Item Master View (Read-Only) page.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { itemUomsApi } from '../../item-uom/api/itemUomApi'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { itemMasterApi } from '../api/itemMasterApi'
import ItemMasterForm from '../components/ItemMasterForm'
import { mapItemMasterFromApi } from '../data/itemMasterApiMapper'
import {
  loadAssetOwnerOptions,
  loadDepreciationMethodOptions,
  loadItemAttributeOptions,
  loadItemBrandOptions,
  loadItemCategoryOptions,
  loadItemSpecificationOptions,
  loadItemStoreOptions,
  loadItemWarehouseOptions,
} from '../data/itemMasterOptions'
import { initialItemMasterValues } from '../validation/itemMasterValidation'

const listPath = '/item/item-master'

function ItemMasterView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { canCreate, canEdit, canList } = useMenuPermissions(listPath)

  const [values, setValues] = useState(initialItemMasterValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uomOptions, setUomOptions] = useState([])
  const [specOptions, setSpecOptions] = useState([])
  const [itemOptions, setItemOptions] = useState([])
  const [deprMethodOptions, setDeprMethodOptions] = useState([])
  const [assetOwnerOptions, setAssetOwnerOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [brandOptions, setBrandOptions] = useState([])
  const [storeOptions, setStoreOptions] = useState([])
  const [warehouseOptions, setWarehouseOptions] = useState([])
  const [attributeOptions, setAttributeOptions] = useState([])

  useEffect(() => {
    let active = true

    Promise.all([
      itemMasterApi.get(id),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
      itemUomsApi.list().catch(() => []),
      loadItemSpecificationOptions().catch(() => []),
      itemMasterApi.list().catch(() => []),
      loadDepreciationMethodOptions().catch(() => []),
      loadAssetOwnerOptions().catch(() => []),
      loadItemCategoryOptions().catch(() => []),
      loadItemBrandOptions().catch(() => []),
      loadItemStoreOptions().catch(() => []),
      loadItemWarehouseOptions().catch(() => []),
      loadItemAttributeOptions().catch(() => []),
    ])
      .then(([record, users, employees, uoms, specs, items, deprMethods, assetOwners, categories, brands, stores, warehouses, attributes]) => {
        if (!active) return
        const userList = Array.isArray(users) ? users : users?.content || users?.data || []
        const userMap = new Map(
          userList.map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empList = Array.isArray(employees) ? employees : employees?.content || employees?.data || []
        const empMap = new Map(
          empList.map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        const uomList = Array.isArray(uoms) ? uoms : uoms?.content || uoms?.data || []
        const uomOpts = uomList
          .filter((u) => String(u.status ?? '1') !== '0')
          .map((u) => ({
            value: String(u.id),
            label: u.unitName || u.name || String(u.id),
          }))
        setUomOptions(uomOpts)
        setSpecOptions(Array.isArray(specs) ? specs : [])
        setDeprMethodOptions(Array.isArray(deprMethods) ? deprMethods : [])
        setAssetOwnerOptions(Array.isArray(assetOwners) ? assetOwners : [])
        setCategoryOptions(Array.isArray(categories) ? categories : [])
        setBrandOptions(Array.isArray(brands) ? brands : [])
        setStoreOptions(Array.isArray(stores) ? stores : [])
        setWarehouseOptions(Array.isArray(warehouses) ? warehouses : [])
        setAttributeOptions(Array.isArray(attributes) ? attributes : [])

        const itemList = Array.isArray(items) ? items : items?.content || items?.data || []
        const itemOpts = itemList
          .filter((item) => String(item.status ?? '1') !== '0')
          .map((item) => ({
            value: String(item.id),
            label: item.itemName || item.name || String(item.id),
          }))
        setItemOptions(itemOpts)

        const mapped = mapItemMasterFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load item master.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <FormPage
        title={'Item Master Details'}
        backTo={canList ? listPath : undefined}
        backLabel={'Back to List'}
        hideCreate={!canCreate}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading item master details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Item Master Details'}
      subtitle={`Viewing item: ${values.ITEM_NAME || id}`}
      backTo={canList ? listPath : undefined}
      backLabel={'Back to List'}
      createTo={canCreate ? `${listPath}/create` : undefined}
      hideCreate={!canCreate}
      hideActions={true}
    >
      <ItemMasterForm
        values={values}
        auditLog={auditLog}
        uomOptions={uomOptions}
        specOptions={specOptions}
        itemOptions={itemOptions}
        deprMethodOptions={deprMethodOptions}
        assetOwnerOptions={assetOwnerOptions}
        categoryOptions={categoryOptions}
        brandOptions={brandOptions}
        storeOptions={storeOptions}
        warehouseOptions={warehouseOptions}
        attributeOptions={attributeOptions}
        readOnly={true}
        isEdit={false}
        onEdit={canEdit ? () => navigate(`${listPath}/${id}/edit`) : undefined}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default ItemMasterView
