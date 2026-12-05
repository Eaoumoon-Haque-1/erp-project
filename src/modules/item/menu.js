/**
 * @file Sidebar menu configuration for the Item module.
 */
export const itemMenu = [
  {
    label: 'Item',
    key: 'item',
    children: [
      {
        label: 'Item Specification',
        key: 'item-specification',
        path: '/item/item-specification',
      },
      {
        label: 'Item Attribute',
        key: 'item-attribute',
        path: '/item/item-attribute',
      },
      {
        label: 'Item Category',
        key: 'item-category',
        path: '/item/item-category',
      },
      {
        label: 'Unit of Measure (UOM)',
        key: 'item-uom',
        path: '/item/item-uom',
      },
      {
        label: 'Item Brand',
        key: 'item-brand',
        path: '/item/item-brand',
      },
      {
        label: 'Item Store',
        key: 'item-store',
        path: '/item/item-store',
      },
      {
        label: 'Item Warehouse',
        key: 'item-warehouse',
        path: '/item/item-warehouse',
      },
      {
        label: 'Item Master',
        key: 'item-master',
        path: '/item/item-master',
      },
    ],
  },
]
