typedef unsigned int u32;
struct ip_mreq_source { u32 multi; u32 iface; u32 source; };
extern int setsockopt(int, int, int, const void*, unsigned int);
extern int* __errno(void);
__attribute__((visibility("default")))
int Java_de_midnox_emby_Mc_join(void* env, void* cls, int fd, int group, int iface, int source) {
    struct ip_mreq_source m; m.multi = (u32)group; m.iface = (u32)iface; m.source = (u32)source;
    if (setsockopt(fd, 0 /*IPPROTO_IP*/, 39 /*IP_ADD_SOURCE_MEMBERSHIP*/, &m, sizeof m) != 0) { int* e = __errno(); return e ? *e : -1; }
    return 0;
}
