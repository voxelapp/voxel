// Stamp the Voxel icon and version info into the Windows exe (electron-builder skips this when signAndEditExecutable is false).
const path = require('path')
exports.default = async function afterPack(ctx) {
  if (ctx.electronPlatformName !== 'win32') return
  const { rcedit } = require('rcedit')
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe')
  const v = ctx.packager.appInfo.version
  await rcedit(exe, { icon: path.join(ctx.packager.projectDir, require('fs').existsSync(path.join(ctx.packager.projectDir, 'public', 'icon.ico')) ? 'public' : '.', 'icon.ico'), 'version-string': { ProductName: 'Voxel', FileDescription: 'Voxel', InternalName: 'Voxel', OriginalFilename: 'Voxel.exe' }, 'file-version': v, 'product-version': v })
}
