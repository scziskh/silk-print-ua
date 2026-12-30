'use client';

import { useTranslations } from 'next-intl';
import styled, { css } from 'styled-components';
import MenuLink from '../../link/menu.link';
import { useState } from 'react';
import { usePathname } from '@/i18n/routing';

const NavbarMenu = () => {
  const tMainMenu = useTranslations('MainMenu');
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  const menuList = [
    { href: '/', label: tMainMenu('homepage') },
    { href: '/services', label: tMainMenu('services') },
    { href: '/products', label: tMainMenu('products') },
    { href: '/our-works', label: tMainMenu('our-works') },
    { href: '/contacts', label: tMainMenu('contacts') },
  ];

  return (
    <StyledNavbar>
      <input type="checkbox" id="menu_toggle" checked={isMobileMenuOpen} onChange={() => setIsMobileMenuOpen(!isMobileMenuOpen)} aria-label="Menu" />
      <StyledBurgerLabel htmlFor="menu_toggle">
        <StyledBurgerIcon />
      </StyledBurgerLabel>
      <StyledMenuList>
        {menuList.map((menuItem, index) => (
          <StyledMenuItem key={index}>
            <MenuLink {...menuItem} />
          </StyledMenuItem>
        ))}
      </StyledMenuList>
    </StyledNavbar>
  );
};

export default NavbarMenu;

const burgerStyles = css`
  display: block;
  position: absolute;
  width: 28px;
  height: 2px;
  background: var(--contrastColor);
  transition-duration: var(--transitionDuration);
`;

const StyledNavbar = styled.nav`
  display: flex;
  align-items: center;

  a {
    color: var(--contrastColor);
  }

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    opacity: 0;
    pointer-events: none;

    &:checked ~ label > span {
      transform: rotate(45deg);
    }

    &:checked ~ label > span::before {
      top: 0;
      transform: rotate(0);
    }

    &:checked ~ label > span::after {
      top: 0;
      transform: rotate(90deg);
    }

    &:checked ~ ul {
      right: 0;
    }
  }
`;

const StyledBurgerLabel = styled.label`
  display: none;
  position: relative;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 10px;
  cursor: pointer;
  z-index: 99;

  @media screen and (max-width: 1024px) {
    display: flex;
  }
`;

const StyledBurgerIcon = styled.span`
  ${burgerStyles}
  &::before {
    ${burgerStyles}
    content: '';
    top: -10px;
  }
  &::after {
    ${burgerStyles}
    content: '';
    top: 10px;
  }
`;

const StyledMenuList = styled.ul`
  display: flex;
  list-style: none;
  gap: 24px;

  @media screen and (max-width: 1024px) {
    display: block;
    position: fixed;
    width: 320px;
    top: 0;
    right: -100%;
    height: 100%;
    padding: 80px;
    margin: 0;
    background: var(--mainGrad);
    box-shadow: var(--darkShadow);
    z-index: 49;
    transition-duration: var(--transitionDuration);

    li {
      display: flex;
      justify-content: center;
      text-align: center;
      padding: 16px 0;
    }
  }
`;

const StyledMenuItem = styled.li``;
