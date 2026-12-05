/**
 * @file Route definitions for the Item module.
 */
import ItemSpecificationBulkCreate from './item-specification/pages/ItemSpecificationBulkCreate'
import ItemSpecificationCreate from './item-specification/pages/ItemSpecificationCreate'
import ItemSpecificationEdit from './item-specification/pages/ItemSpecificationEdit'
import ItemSpecificationList from './item-specification/pages/ItemSpecificationList'
import ItemSpecificationView from './item-specification/pages/ItemSpecificationView'
import ItemMasterCreate from './item-master/pages/ItemMasterCreate'
import ItemMasterEdit from './item-master/pages/ItemMasterEdit'
import ItemMasterList from './item-master/pages/ItemMasterList'
import ItemMasterView from './item-master/pages/ItemMasterView'
import ItemAttributeBulkCreate from './item-attribute/pages/ItemAttributeBulkCreate'
import ItemAttributeCreate from './item-attribute/pages/ItemAttributeCreate'
import ItemAttributeEdit from './item-attribute/pages/ItemAttributeEdit'
import ItemAttributeList from './item-attribute/pages/ItemAttributeList'
import ItemAttributeView from './item-attribute/pages/ItemAttributeView'
import ItemUomCreate from './item-uom/pages/ItemUomCreate'
import ItemUomEdit from './item-uom/pages/ItemUomEdit'
import ItemUomList from './item-uom/pages/ItemUomList'
import ItemUomView from './item-uom/pages/ItemUomView'
import ItemCategoryBulkCreate from './item-category/pages/ItemCategoryBulkCreate'
import ItemCategoryCreate from './item-category/pages/ItemCategoryCreate'
import ItemCategoryEdit from './item-category/pages/ItemCategoryEdit'
import ItemCategoryList from './item-category/pages/ItemCategoryList'
import ItemCategoryView from './item-category/pages/ItemCategoryView'
import ItemStoreCreate from './item-store/pages/ItemStoreCreate'
import ItemStoreEdit from './item-store/pages/ItemStoreEdit'
import ItemStoreList from './item-store/pages/ItemStoreList'
import ItemStoreView from './item-store/pages/ItemStoreView'
import ItemWarehouseCreate from './item-warehouse/pages/ItemWarehouseCreate'
import ItemWarehouseEdit from './item-warehouse/pages/ItemWarehouseEdit'
import ItemWarehouseList from './item-warehouse/pages/ItemWarehouseList'
import ItemWarehouseView from './item-warehouse/pages/ItemWarehouseView'
import ItemBrandCreate from './item-brand/pages/ItemBrandCreate'
import ItemBrandEdit from './item-brand/pages/ItemBrandEdit'
import ItemBrandList from './item-brand/pages/ItemBrandList'
import ItemBrandView from './item-brand/pages/ItemBrandView'

export const itemRoutes = [
  {
    path: 'item/item-specification',
    element: <ItemSpecificationList />,
  },
  {
    path: 'item/item-specification/create',
    element: <ItemSpecificationCreate />,
  },
  {
    path: 'item/item-specification/bulk-create',
    element: <ItemSpecificationBulkCreate />,
  },
  {
    path: 'item/item-specification/:id/edit',
    element: <ItemSpecificationEdit />,
  },
  {
    path: 'item/item-specification/:id/view',
    element: <ItemSpecificationView />,
  },
  {
    path: 'item/item-master',
    element: <ItemMasterList />,
  },
  {
    path: 'item/item-master/create',
    element: <ItemMasterCreate />,
  },
  {
    path: 'item/item-master/:id/edit',
    element: <ItemMasterEdit />,
  },
  {
    path: 'item/item-master/:id/view',
    element: <ItemMasterView />,
  },
  {
    path: 'item/item-attribute',
    element: <ItemAttributeList />,
  },
  {
    path: 'item/item-attribute/create',
    element: <ItemAttributeCreate />,
  },
  {
    path: 'item/item-attribute/bulk-create',
    element: <ItemAttributeBulkCreate />,
  },
  {
    path: 'item/item-attribute/:id/edit',
    element: <ItemAttributeEdit />,
  },
  {
    path: 'item/item-attribute/:id/view',
    element: <ItemAttributeView />,
  },
  {
    path: 'item/item-uom',
    element: <ItemUomList />,
  },
  {
    path: 'item/item-uom/create',
    element: <ItemUomCreate />,
  },
  {
    path: 'item/item-uom/:id/edit',
    element: <ItemUomEdit />,
  },
  {
    path: 'item/item-uom/:id/view',
    element: <ItemUomView />,
  },
  {
    path: 'item/item-category',
    element: <ItemCategoryList />,
  },
  {
    path: 'item/item-category/create',
    element: <ItemCategoryCreate />,
  },
  {
    path: 'item/item-category/bulk-create',
    element: <ItemCategoryBulkCreate />,
  },
  {
    path: 'item/item-category/:id/edit',
    element: <ItemCategoryEdit />,
  },
  {
    path: 'item/item-category/:id/view',
    element: <ItemCategoryView />,
  },
  {
    path: 'item/item-store',
    element: <ItemStoreList />,
  },
  {
    path: 'item/item-store/create',
    element: <ItemStoreCreate />,
  },
  {
    path: 'item/item-store/:storeId/edit',
    element: <ItemStoreEdit />,
  },
  {
    path: 'item/item-store/:storeId/view',
    element: <ItemStoreView />,
  },
  {
    path: 'item/item-warehouse',
    element: <ItemWarehouseList />,
  },
  {
    path: 'item/item-warehouse/create',
    element: <ItemWarehouseCreate />,
  },
  {
    path: 'item/item-warehouse/:warehouseId/edit',
    element: <ItemWarehouseEdit />,
  },
  {
    path: 'item/item-warehouse/:warehouseId/view',
    element: <ItemWarehouseView />,
  },
  {
    path: 'item/item-brand',
    element: <ItemBrandList />,
  },
  {
    path: 'item/item-brand/create',
    element: <ItemBrandCreate />,
  },
  {
    path: 'item/item-brand/:brandId/edit',
    element: <ItemBrandEdit />,
  },
  {
    path: 'item/item-brand/:brandId/view',
    element: <ItemBrandView />,
  },
]
