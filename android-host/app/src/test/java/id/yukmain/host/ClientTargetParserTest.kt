package id.yukmain.host

import id.yukmain.host.network.ClientTargetParseResult
import id.yukmain.host.network.ClientTargetParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ClientTargetParserTest {

    @Test
    fun parsesBareIpToDefaultPort8080WithOptionalRoomCode() {
        val res = ClientTargetParser.parse("192.168.43.1", "abc123")
        assertTrue(res is ClientTargetParseResult.Success)
        val target = (res as ClientTargetParseResult.Success).target
        assertEquals("http://192.168.43.1:8080/?room=ABC123", target.url)
        assertEquals("192.168.43.1", target.host)
        assertEquals(8080, target.port)
        assertEquals("ABC123", target.roomCode)
    }

    @Test
    fun preservesFullQrRoomAndStageUrl() {
        val res = ClientTargetParser.parse("http://192.168.1.24:8080/?room=XY98ZT&stage=1", "IGNORED")
        assertTrue(res is ClientTargetParseResult.Success)
        val target = (res as ClientTargetParseResult.Success).target
        assertEquals("http://192.168.1.24:8080/?room=XY98ZT&stage=1", target.url)
        assertEquals("192.168.1.24", target.host)
        assertEquals("XY98ZT", target.roomCode)
    }

    @Test
    fun rejectsWifiQrAndUnsafeSchemes() {
        val wifi = ClientTargetParser.parse("WIFI:T:WPA;S:YukMainHost;P:secret123;;")
        assertTrue(wifi is ClientTargetParseResult.Error)

        val js = ClientTargetParser.parse("javascript:alert(1)")
        assertTrue(js is ClientTargetParseResult.Error)
    }

    @Test
    fun permitsActiveLanHostWhileBlockingUnrelatedDomains() {
        assertTrue(ClientTargetParser.isHostPermitted("192.168.43.1", "192.168.43.1"))
        assertTrue(ClientTargetParser.isHostPermitted("127.0.0.1", "192.168.43.1"))
        assertFalse(ClientTargetParser.isHostPermitted("evil.example.com", "192.168.43.1"))
    }
}
