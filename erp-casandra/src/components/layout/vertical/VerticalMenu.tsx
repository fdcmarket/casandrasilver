// Next Imports
import { useParams } from 'next/navigation'

// MUI Imports
import { useTheme } from '@mui/material/styles'

// Third-party Imports
import PerfectScrollbar from 'react-perfect-scrollbar'

// Type Imports
import type { getDictionary } from '@/utils/getDictionary'
import type { VerticalMenuContextProps } from '@menu/components/vertical-menu/Menu'

// Component Imports
import { Menu, SubMenu, MenuItem, MenuSection } from '@menu/vertical-menu'
import CustomChip from '@core/components/mui/Chip'

// import { GenerateVerticalMenu } from '@components/GenerateMenu'

// Hook Imports
import useVerticalNav from '@menu/hooks/useVerticalNav'

// Styled Component Imports
import StyledVerticalNavExpandIcon from '@menu/styles/vertical/StyledVerticalNavExpandIcon'

// Style Imports
import menuItemStyles from '@core/styles/vertical/menuItemStyles'
import menuSectionStyles from '@core/styles/vertical/menuSectionStyles'

// Menu Data Imports
// import menuData from '@/data/navigation/verticalMenuData'

type RenderExpandIconProps = {
  open?: boolean
  transitionDuration?: VerticalMenuContextProps['transitionDuration']
}

type Props = {
  dictionary: Awaited<ReturnType<typeof getDictionary>>
  scrollMenu: (container: any, isPerfectScrollbar: boolean) => void
}

const RenderExpandIcon = ({ open, transitionDuration }: RenderExpandIconProps) => (
  <StyledVerticalNavExpandIcon open={open} transitionDuration={transitionDuration}>
    <i className='tabler-chevron-right' />
  </StyledVerticalNavExpandIcon>
)

const VerticalMenu = ({ dictionary, scrollMenu }: Props) => {
  // Hooks
  const theme = useTheme()
  const verticalNavOptions = useVerticalNav()
  const params = useParams()

  // Vars
  const { isBreakpointReached, transitionDuration } = verticalNavOptions
  const { lang: locale } = params

  const ScrollWrapper = isBreakpointReached ? 'div' : PerfectScrollbar

  return (
    // eslint-disable-next-line lines-around-comment
    /* Custom scrollbar instead of browser scroll, remove if you want browser scroll only */
    <ScrollWrapper
      {...(isBreakpointReached
        ? {
            className: 'bs-full overflow-y-auto overflow-x-hidden',
            onScroll: container => scrollMenu(container, false)
          }
        : {
            options: { wheelPropagation: false, suppressScrollX: true },
            onScrollY: container => scrollMenu(container, true)
          })}
    >
      {/* Incase you also want to scroll NavHeader to scroll with Vertical Menu, remove NavHeader from above and paste it below this comment */}
      {/* Vertical Menu */}
      <Menu
        popoutMenuOffset={{ mainAxis: 23 }}
        menuItemStyles={menuItemStyles(verticalNavOptions, theme)}
        renderExpandIcon={({ open }) => <RenderExpandIcon open={open} transitionDuration={transitionDuration} />}
        renderExpandedMenuItemIcon={{ icon: <i className='tabler-circle text-xs' /> }}
        menuSectionStyles={menuSectionStyles(verticalNavOptions, theme)}
      >
        {/* Dashboard */}
        <SubMenu
          label='Dashboard'
          icon={<i className='tabler-dashboard' />}
        >
          <MenuItem href='/en/dashboard/stok' icon={<i className='tabler-package' />}>
            Ringkasan Stok
          </MenuItem>
          <MenuItem href='/en/dashboard/penjualan' icon={<i className='tabler-chart-bar' />}>
            Ringkasan Penjualan
          </MenuItem>
          <MenuItem href='/en/dashboard/pembelian' icon={<i className='tabler-shopping-cart' />}>
            Ringkasan Pembelian
          </MenuItem>
        </SubMenu>

        {/* Data Barang */}
        <MenuSection label='Data Barang'>
          <MenuItem href='/en/apps/barang/stok/list' icon={<i className='tabler-list-details' />}>
            Daftar Stok Barang
          </MenuItem>
          <MenuItem href='/en/apps/barang/stok/manage' icon={<i className='tabler-edit' />}>
            Kelola Stok
          </MenuItem>
          <MenuItem href='/en/apps/casandra/stok/stok-masuk' icon={<i className='tabler-arrow-down-circle' />}>
            Stok Masuk
          </MenuItem>
          <MenuItem href='/en/apps/casandra/stok/stok-keluar' icon={<i className='tabler-arrow-up-circle' />}>
            Stok Keluar
          </MenuItem>
          <MenuItem href='/en/apps/casandra/stok/stokopname' icon={<i className='tabler-clipboard-check' />}>
            Stok Opname
          </MenuItem>
            <MenuItem href='/en/apps/casandra/stok/history-barang' icon={<i className='tabler-clock' />}>
            Histori Barang
            </MenuItem>
        </MenuSection>

        {/* Data Transaksi */}
        <MenuSection label='Data Transaksi'>
          <MenuItem href='/en/apps/casandra/transaksi/pembelian' icon={<i className='tabler-shopping-cart-plus' />}>
            Daftar Pembelian
          </MenuItem>
            <MenuItem href='/en/apps/casandra/transaksi/pembelian/kelola' icon={<i className='tabler-tools' />}>
            Pengelolaan Barang Pembelian
            </MenuItem>
            <MenuItem href='/en/apps/casandra/transaksi/pembelian/barang-rusak' icon={<i className='tabler-alert-circle' />}>
            Kelola Barang Rusak
            </MenuItem>
          <MenuItem href='/en/apps/casandra/transaksi/penjualan/' icon={<i className='tabler-cash' />}>
            Daftar Penjualan
          </MenuItem>
          <MenuItem href='/en/apps/casandra/transaksi/layanan/' icon={<i className='tabler-tool' />}>
            Layanan
          </MenuItem>
          <MenuItem href='/en/apps/casandra/transaksi/order/' icon={<i className='tabler-file-invoice' />}>
            Pesanan
          </MenuItem>
        </MenuSection>

        {/* Konsumen */}
        <MenuSection label='Konsumen'>
          <MenuItem href='/en/apps/casandra/master/customer' icon={<i className='tabler-users' />}>
            Kelola Data Konsumen
          </MenuItem>
          <MenuItem href='/en/apps/casandra/transaksi/customer-history' icon={<i className='tabler-history' />}>
            Riwayat Transaksi Konsumen
          </MenuItem>
        </MenuSection>

        {/* Pengaturan */}
        <MenuSection label='Pengaturan'>
          <MenuItem href='/en/pengaturan/profil' icon={<i className='tabler-user' />}>
            Profil Pengguna
          </MenuItem>
          <MenuItem href='/en/pengaturan/toko' icon={<i className='tabler-building-store' />}>
            Pengaturan Toko
          </MenuItem>
          <MenuItem href='/en/apps/casandra/user' icon={<i className='tabler-user-plus' />}>
            Manajemen Pengguna
          </MenuItem>
          <MenuItem href='/en/pengaturan/menu' icon={<i className='tabler-settings' />}>
            Manajemen Menu
          </MenuItem>
        </MenuSection>

        {/* Data Keuangan */}
        <MenuSection label='Data Keuangan'>
          <MenuItem href='/en/apps/casandra/keuangan/pemasukan' icon={<i className='tabler-arrow-down-left' />}>
            Pemasukan
          </MenuItem>
          <MenuItem href='/en/apps/casandra/keuangan/pengeluaran' icon={<i className='tabler-arrow-up-right' />}>
            Pengeluaran
          </MenuItem>
          <MenuItem href='/en/apps/casandra/keuangan/alur-kas' icon={<i className='tabler-trending-up tabler-trending-down' />}>
            Arus Kas
          </MenuItem>
          <MenuItem href='/en/apps/casandra/keuangan/riwayat' icon={<i className='tabler-chart-pie' />}>
            Akumulasi Keuangan
          </MenuItem>
          <MenuItem href='/en/apps/casandra/keuangan/piutang' icon={<i className='tabler-calculator' />}>
            Hitung Piutang
          </MenuItem>
        </MenuSection>

        {/* Bantuan */}
        <MenuSection label='Bantuan'>
          <MenuItem
            href='/en/bantuan/chatbot'
            icon={<i className='tabler-robot' />}
            suffix={<CustomChip label='Beta' size='small' color='info' round='true' />}
          >
            Chatbot AI
          </MenuItem>
          <MenuItem href='/en/bantuan/faq' icon={<i className='tabler-help-circle' />}>
            Dokumentasi / FAQ
          </MenuItem>
        </MenuSection>

        {/* Data Master */}
        <MenuSection label='Data Master'>
          <MenuItem href='/en/apps/casandra/master/kadar' icon={<i className='tabler-percentage' />}>
            Master Kadar
          </MenuItem>
          <MenuItem href='/en/apps/casandra/master/jenis-input-barang' icon={<i className='tabler-category' />}>
            Master Jenis Input Barang
          </MenuItem>
          <MenuItem href='/en/apps/casandra/master/jenis-pelanggan' icon={<i className='tabler-user-star' />}>
            Master Jenis Konsumen
          </MenuItem>
          <MenuItem href='/en/apps/casandra/master/jenis-barang' icon={<i className='tabler-tags' />}>
            Master Jenis Barang
          </MenuItem>
          <MenuItem href='/en/apps/casandra/master/jenis-pembelian-barang' icon={<i className='tabler-flag' />}>
            Master Jenis Pembelian Barang
          </MenuItem>
          <MenuItem href='/en/apps/casandra/master/supplier' icon={<i className='tabler-truck' />}>
            Master Supplier
          </MenuItem>
            <MenuItem href='/en/apps/casandra/master/bank' icon={<i className='tabler-building-bank' />}>
            Master Bank
            </MenuItem>
            <MenuItem href='/en/apps/casandra/master/jenis-pembayaran' icon={<i className='tabler-credit-card' />}>
            Master Jenis Pembayaran
            </MenuItem>
        </MenuSection>
        <MenuSection label='Laporan'>
          <MenuItem href='/en/apps/casandra/reports/payments' icon={<i className='tabler-report-money' />}>
            Laporan Pembayaran
          </MenuItem>
        </MenuSection>
        
         {/* Import */}
         <SubMenu
          label='import'
          icon={<i className='tabler-file-import' />}
        >
          <MenuItem href='/en/apps/casandra/import/customer' icon={<i className='tabler-user-plus' />}>
            Customer
          </MenuItem>
        </SubMenu>

      </Menu>

      {/* <Menu
        popoutMenuOffset={{ mainAxis: 23 }}
        menuItemStyles={menuItemStyles(verticalNavOptions, theme)}
        renderExpandIcon={({ open }) => <RenderExpandIcon open={open} transitionDuration={transitionDuration} />}
        renderExpandedMenuItemIcon={{ icon: <i className='tabler-circle text-xs' /> }}
        menuSectionStyles={menuSectionStyles(verticalNavOptions, theme)}
      >
        <GenerateVerticalMenu menuData={menuData(dictionary)} />
      </Menu> */}
    </ScrollWrapper>
  )
}

export default VerticalMenu
