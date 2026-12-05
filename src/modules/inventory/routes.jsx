/**
 * @file Route registry for Inventory.
 */
import ItemCreate from './item/pages/ItemCreate'
import ItemEdit from './item/pages/ItemEdit'
import ItemList from './item/pages/ItemList'
import ItemView from './item/pages/ItemView'

export const inventoryRoutes = [
  {
    path: 'inventory/item',
    element: <ItemList />,
  },
  {
    path: 'inventory/item/create',
    element: <ItemCreate />,
  },
  {
    path: 'inventory/item/:itemId/edit',
    element: <ItemEdit />,
  },
  {
    path: 'inventory/item/:itemId/view',
    element: <ItemView />,
  },
]

