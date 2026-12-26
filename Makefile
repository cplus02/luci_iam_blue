# SPDX-License-Identifier: LGPL-3.0-or-later

include $(TOPDIR)/rules.mk

PKG_NAME:=luci-theme-cleanblue
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=LGPL-3.0-or-later

LUCI_TITLE:=Clean Blue Theme for OpenWrt LuCI
LUCI_DEPENDS:=

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
