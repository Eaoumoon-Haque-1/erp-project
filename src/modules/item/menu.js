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
        label: 'Item Master',
        key: 'item-master',
        path: '/item/item-master',
      },
    ],
  },
]
