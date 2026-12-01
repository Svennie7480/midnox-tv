typedef unsigned int u32;
struct ip_mreq_source { u32 multi; u32 iface; u32 source; };
struct ss { unsigned short family; unsigned char data[126]; } __attribute__((aligned(sizeof(void*))));
struct gsr { u32 iface; struct ss group; struct ss source; };
extern int setsockopt(int, int, int, const void*, unsigned int);
extern int* __errno(void);
static int err(void) { int* e = __errno(); return e ? *e : -1; }
static void fill(struct ss* s, u32 a) { unsigned char* p = (unsigned char*)s; for (unsigned i = 0; i < sizeof *s; i++) p[i] = 0; s->family = 2; s->data[2] = a & 0xff; s->data[3] = (a >> 8) & 0xff; s->data[4] = (a >> 16) & 0xff; s->data[5] = (a >> 24) & 0xff; }
/* IP_ADD_SOURCE_MEMBERSHIP (39) */
__attribute__((visibility("default")))
int Java_de_midnox_emby_Mc_join(void* env, void* cls, int fd, int group, int iface, int source) {
    struct ip_mreq_source m; m.multi = (u32)group; m.iface = (u32)iface; m.source = (u32)source;
    return setsockopt(fd, 0, 39, &m, sizeof m) != 0 ? err() : 0;
}
/* MCAST_JOIN_SOURCE_GROUP (46) mit Schnittstellen-Index – so macht es VLC */
__attribute__((visibility("default")))
int Java_de_midnox_emby_Mc_join2(void* env, void* cls, int fd, int group, int ifindex, int source) {
    struct gsr g; unsigned char* p = (unsigned char*)&g; for (unsigned i = 0; i < sizeof g; i++) p[i] = 0;
    g.iface = (u32)ifindex; fill(&g.group, (u32)group); fill(&g.source, (u32)source);
    return setsockopt(fd, 0, 46, &g, sizeof g) != 0 ? err() : 0;
}
