using System.Reflection;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace MethodLibrary.Tests;

/// <summary>
/// Một dòng trong tệp CSV: Id, các tham số, Expected, Defect, Technique.
/// Expected luôn là kết quả theo đặc tả, kể cả khi thư viện hiện trả về sai.
/// </summary>
public sealed record TestCase(string Id, string[] Args, string Expected, string Defect, string Technique)
{
    public bool HasKnownDefect => Defect.Length > 0;

    public int Int(int index) => int.Parse(Args[index]);

    public long Long(int index) => long.Parse(Args[index]);

    /// <summary>EMPTY là chuỗi rỗng, NULL là tham chiếu null.</summary>
    public string? Text(int index) => Args[index] switch
    {
        "EMPTY" => "",
        "NULL" => null,
        var text => text,
    };

    /// <summary>Mảng số nguyên viết dạng 5|2|8|1.</summary>
    public int[] Ints(int index) =>
        Args[index] == "EMPTY" ? [] : Array.ConvertAll(Args[index].Split('|'), int.Parse);

    /// <summary>
    /// Đọc dữ liệu và từ chối dòng sai cấu trúc. Một dấu phẩy thừa làm lệch cột có thể khiến
    /// ca kiểm thử luôn đạt mà không kiểm tra gì.
    /// </summary>
    public static IEnumerable<object[]> Load(string function)
    {
        var file = Path.Combine(AppContext.BaseDirectory, "Data", $"{function}.csv");
        var lines = File.ReadLines(file).Where(line => line.Length > 0).Select(line => line.Split(','));
        var columns = 0;
        foreach (var cells in lines)
        {
            if (columns == 0)
            {
                columns = cells.Length;
                continue;
            }
            if (cells.Length != columns || (cells[^2].Length > 0 && !cells[^2].StartsWith("LIB-")))
                throw new InvalidDataException($"{function}.csv: dòng {cells[0]} sai cấu trúc.");
            yield return [new TestCase(cells[0], cells[1..^3], cells[^3], cells[^2], cells[^1])];
        }
    }

    public static string DisplayName(MethodInfo method, object[] data)
    {
        var test = (TestCase)data[0];
        var defect = test.HasKnownDefect ? $" [{test.Defect}]" : "";
        return $"{test.Id} {method.Name}({string.Join(", ", test.Args)}) = {test.Expected}{defect}";
    }
}

public static class Spec
{
    /// <summary>
    /// So kết quả thật với đặc tả. Khi <paramref name="hasDefect"/> là true, test yêu cầu lỗi
    /// vẫn còn tái hiện, để thư viện gốc được sửa thì test báo ngay và nhãn lỗi được gỡ.
    /// </summary>
    public static void Verify(TestCase test, bool hasDefect, Func<string> act)
    {
        string actual;
        try
        {
            actual = act();
        }
        catch (Exception exception) when (exception is not UnitTestAssertException)
        {
            actual = $"throws {exception.GetType().Name}";
        }

        var expected = test.Expected == "EMPTY" ? "" : test.Expected;
        var matches = expected == "throws Exception"
            ? actual.StartsWith("throws ")
            : actual == expected;

        if (hasDefect)
            Assert.IsFalse(matches, $"{test.Defect} không còn tái hiện ở {test.Id}. Hãy xóa mã lỗi khỏi tệp CSV.");
        else
            Assert.IsTrue(matches, $"{test.Id}: mong đợi \"{expected}\", nhận được \"{actual}\".");
    }
}
