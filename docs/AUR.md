# AUR package

`packaging/aur/` holds the `ocx-bin` package for Arch Linux (and derivatives such as CachyOS).
It installs the prebuilt release binary to `/usr/bin/ocx`.

## Install locally

```sh
cd packaging/aur
makepkg -si
```

## Publish to the AUR

Publishing needs an [AUR account](https://aur.archlinux.org) with an SSH key registered:

```sh
git clone ssh://aur@aur.archlinux.org/ocx-bin.git
cp packaging/aur/PKGBUILD packaging/aur/.SRCINFO ocx-bin/
cd ocx-bin
git add PKGBUILD .SRCINFO
git commit -m "ocx-bin $(grep '^pkgver=' PKGBUILD | cut -d= -f2)"
git push
```

## Update for a new release

After the GitHub release exists, refresh the version and both checksums:

```sh
./packaging/aur/update.sh 2.5.1-ocx.2
```

The script downloads both release archives, computes their SHA-256 sums and rewrites
`PKGBUILD` and `.SRCINFO`. Run `makepkg --printsrcinfo > .SRCINFO` in `packaging/aur`
if you edit the PKGBUILD by hand.
