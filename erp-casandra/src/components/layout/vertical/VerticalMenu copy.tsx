// components/VerticalMenu.tsx
'use client'

import { useParams } from 'next/navigation'
import { useTheme } from '@mui/material/styles'
import PerfectScrollbar from 'react-perfect-scrollbar'
import type { getDictionary } from '@/utils/getDictionary'
import type { VerticalMenuContextProps } from '@menu/components/vertical-menu/Menu'
import { Menu, SubMenu, MenuItem, MenuSection } from '@menu/vertical-menu'
import CustomChip from '@core/components/mui/Chip'
import useVerticalNav from '@menu/hooks/useVerticalNav'
import StyledVerticalNavExpandIcon from '@menu/styles/vertical/StyledVerticalNavExpandIcon'
import menuItemStyles from '@core/styles/vertical/menuItemStyles'
import menuSectionStyles from '@core/styles/vertical/menuSectionStyles'
import { useUserMenu } from '@/hooks/useUserMenu'
import CircularProgress from '@mui/material/CircularProgress'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'


type RenderExpandIconProps = {
  open?: boolean
  transitionDuration?: VerticalMenuContextProps['transitionDuration']
}

type Props = {
  dictionary: Awaited<ReturnType<typeof getDictionary>>
  scrollMenu: (container: any, isPerfectScrollbar: boolean) => void
  userId: string
}

const RenderExpandIcon = ({ open, transitionDuration }: RenderExpandIconProps) => (
  <StyledVerticalNavExpandIcon open={open} transitionDuration={transitionDuration}>
    <i className='tabler-chevron-right' />
  </StyledVerticalNavExpandIcon>
)

const VerticalMenu = ({ dictionary, scrollMenu, userId }: Props) => {
  const theme = useTheme()
  const verticalNavOptions = useVerticalNav()
  const params = useParams()
  const { data, loading } = useUserMenu(userId)

  const { isBreakpointReached, transitionDuration } = verticalNavOptions
  const { lang: locale } = params

  const ScrollWrapper = isBreakpointReached ? 'div' : PerfectScrollbar

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="200px">
        <CircularProgress />
      </Box>
    )
  }

  if (!data) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="200px">
        <Typography color="error">Failed to load menu</Typography>
      </Box>
    )
  }

  return (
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
      <Menu
        popoutMenuOffset={{ mainAxis: 23 }}
        menuItemStyles={menuItemStyles(verticalNavOptions, theme)}
        renderExpandIcon={({ open }) => <RenderExpandIcon open={open} transitionDuration={transitionDuration} />}
        renderExpandedMenuItemIcon={{ icon: <i className='tabler-circle text-xs' /> }}
        menuSectionStyles={menuSectionStyles(verticalNavOptions, theme)}
      >
        {/* Dashboard */}
        {data.menus.dashboard && (
          <SubMenu label={data.menus.dashboard.label} icon={<i className='tabler-dashboard' />}>
            {data.menus.dashboard.items.map((item, index) => (
              <MenuItem key={index} href={item.href} icon={<i className={item.icon} />}>
                {item.label}
              </MenuItem>
            ))}
          </SubMenu>
        )}

        {/* Data Barang */}
        {data.menus.dataBarang && (
          <MenuSection label={data.menus.dataBarang.label}>
            {data.menus.dataBarang.items.map((item, index) => (
              <MenuItem key={index} href={item.href} icon={<i className={item.icon} />}>
                {item.label}
              </MenuItem>
            ))}
          </MenuSection>
        )}

        {/* Data Transaksi */}
        {data.menus.dataTransaksi && (
          <MenuSection label={data.menus.dataTransaksi.label}>
            {data.menus.dataTransaksi.items.map((item, index) => (
              <MenuItem key={index} href={item.href} icon={<i className={item.icon} />}>
                {item.label}
              </MenuItem>
            ))}
          </MenuSection>
        )}

        {/* Konsumen */}
        {data.menus.konsumen && (
          <MenuSection label={data.menus.konsumen.label}>
            {data.menus.konsumen.items.map((item, index) => (
              <MenuItem key={index} href={item.href} icon={<i className={item.icon} />}>
                {item.label}
              </MenuItem>
            ))}
          </MenuSection>
        )}

        {/* Pengaturan */}
        {data.menus.pengaturan && (
          <MenuSection label={data.menus.pengaturan.label}>
            {data.menus.pengaturan.items.map((item, index) => (
              <MenuItem key={index} href={item.href} icon={<i className={item.icon} />}>
                {item.label}
              </MenuItem>
            ))}
          </MenuSection>
        )}

        {/* Data Keuangan */}
        {data.menus.dataKeuangan && (
          <MenuSection label={data.menus.dataKeuangan.label}>
            {data.menus.dataKeuangan.items.map((item, index) => (
              <MenuItem key={index} href={item.href} icon={<i className={item.icon} />}>
                {item.label}
              </MenuItem>
            ))}
          </MenuSection>
        )}

        {/* Bantuan */}
        {data.menus.bantuan && (
          <MenuSection label={data.menus.bantuan.label}>
            {data.menus.bantuan.items.map((item, index) => (
              <MenuItem 
                key={index} 
                href={item.href} 
                icon={<i className={item.icon} />}
                suffix={item.label === 'Chatbot AI' ? <CustomChip label='Beta' size='small' color='info' round='true' /> : undefined}
              >
                {item.label}
              </MenuItem>
            ))}
          </MenuSection>
        )}

        {/* Data Master */}
        {data.menus.dataMaster && (
          <MenuSection label={data.menus.dataMaster.label}>
            {data.menus.dataMaster.items.map((item, index) => (
              <MenuItem key={index} href={item.href} icon={<i className={item.icon} />}>
                {item.label}
              </MenuItem>
            ))}
          </MenuSection>
        )}
      </Menu>
    </ScrollWrapper>
  )
}

export default VerticalMenu
