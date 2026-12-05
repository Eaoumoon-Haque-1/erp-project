/** @file Sidebar menu configuration for the top-level Procure to Pay module. */
export const procureToPayMenu = [
  {
    label: 'Procure to Pay (P2P)',
    key: 'procure-to-pay',
    children: [
      {
        label: 'Procurement Settings',
        key: 'procurement-settings',
        children: [
          {
            label: 'Item Information',
            key: 'item',
            path: '/procure-to-pay/procurement-settings/item',
            aliases: ['/inventory/item'],
          },
        ],
      },
    ],
  },
]
